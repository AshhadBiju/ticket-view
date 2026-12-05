import { addDaysToDateKey, toDateKey, toIsoFromLocal } from '@/lib/format'
import { RULES } from '@/mock-server/rules'
import { DAILY_START_TIMES, MOVIE_SEEDS, SEED_DAYS } from '@/mock-server/seed/movies'
import { THEATRE_SEEDS } from '@/mock-server/seed/theatres'
import { calculatePrice } from '@/mock-server/services/pricing'
import type { BookingRecord, MockDatabase, ShowRecord } from '@/mock-server/store'
import type { Theatre } from '@/types/theatre'

/** Small deterministic random generator, so the seed looks the same on every restart. */
function createRandom(seedText: string) {
    let seed = [...seedText].reduce(
        (hash, char) => (hash * 31 + char.charCodeAt(0)) | 0,
        7
    )
    return () => {
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

function createShows(theatres: Theatre[], now: Date): ShowRecord[] {
    const todayKey = toDateKey(now)

    return theatres.flatMap((theatre, theatreIndex) =>
        Array.from({ length: SEED_DAYS }, (_, dayOffset) => {
            const dateKey = addDaysToDateKey(todayKey, dayOffset)

            return DAILY_START_TIMES.map((time, slotIndex): ShowRecord => {
                const movie =
                    MOVIE_SEEDS[
                        (theatreIndex + slotIndex + dayOffset) % MOVIE_SEEDS.length
                    ]
                const startsAt = toIsoFromLocal(dateKey, time)
                const endsAt = new Date(
                    new Date(startsAt).getTime() + movie.durationMinutes * 60_000
                ).toISOString()

                return {
                    id: `${theatre.id}-${dateKey}-${time.replace(':', '')}`,
                    theatreId: theatre.id,
                    movie: {
                        title: movie.title,
                        language: movie.language,
                        durationMinutes: movie.durationMinutes,
                        certificate: movie.certificate,
                    },
                    projection: movie.is3D ? '3D' : '2D',
                    startsAt,
                    endsAt,
                    glassesFee: movie.is3D ? RULES.glassesFeePerSeat : 0,
                }
            })
        }).flat()
    )
}

/** Fills each show partly with "box office" bookings so seat maps look realistic. */
function createBoxOfficeBookings(
    theatres: Theatre[],
    shows: ShowRecord[],
    now: Date
): BookingRecord[] {
    return shows.map((show, index) => {
        const theatre = theatres.find((item) => item.id === show.theatreId)!
        const random = createRandom(show.id)
        const fillRate = 0.1 + random() * 0.55

        const seatIds = theatre.layout.rows
            .flatMap((row) => row.seats)
            .filter(() => random() < fillRate)
            .map((seat) => seat.id)

        return {
            id: `seed-${index}`,
            reference: `BOX${String(index).padStart(4, '0')}`,
            showId: show.id,
            seatIds,
            customerName: 'Box office',
            phone: '0000000000',
            status: 'CONFIRMED',
            price: calculatePrice(theatre, show, seatIds),
            createdAt: now.toISOString(),
        }
    })
}

/**
 * A demo customer (phone 9876543210) with a booking ready to try
 * "My bookings" and cancellation straight away.
 */
function createDemoCustomerBooking(
    theatres: Theatre[],
    shows: ShowRecord[],
    boxOffice: BookingRecord[],
    now: Date
): BookingRecord[] {
    const tomorrowShow = shows.find(
        (show) =>
            show.theatreId === 'grand-palladium-bengaluru' &&
            new Date(show.startsAt).getTime() > now.getTime() + 24 * 60 * 60 * 1000
    )
    if (!tomorrowShow) return []

    const theatre = theatres.find((item) => item.id === tomorrowShow.theatreId)!
    const taken = new Set(
        boxOffice.filter((b) => b.showId === tomorrowShow.id).flatMap((b) => b.seatIds)
    )
    const seatIds = theatre.layout.rows
        .find((row) => row.label === 'G')!
        .seats.filter((seat) => !taken.has(seat.id))
        .slice(0, 2)
        .map((seat) => seat.id)

    return [
        {
            id: 'demo-booking-1',
            reference: 'BKDEMO1',
            showId: tomorrowShow.id,
            seatIds,
            customerName: 'Demo Customer',
            phone: '9876543210',
            status: 'CONFIRMED',
            price: calculatePrice(theatre, tomorrowShow, seatIds),
            createdAt: now.toISOString(),
        },
    ]
}

export function seedDatabase(now: Date): MockDatabase {
    const theatres: Theatre[] = THEATRE_SEEDS.map((seed) => ({
        ...seed,
        totalSeats: seed.layout.rows.reduce((sum, row) => sum + row.seats.length, 0),
    }))
    const shows = createShows(theatres, now)
    const boxOffice = createBoxOfficeBookings(theatres, shows, now)

    return {
        seededOn: toDateKey(now),
        theatres,
        shows,
        holds: [],
        bookings: [
            ...boxOffice,
            ...createDemoCustomerBooking(theatres, shows, boxOffice, now),
        ],
        idempotencyKeys: {},
    }
}
