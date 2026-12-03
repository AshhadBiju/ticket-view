import { notFound } from '@/mock-server/errors'
import { describeSeats, getCancellationPolicy } from '@/mock-server/services/pricing'
import { getBookedSeatIds, getHeldSeatIds } from '@/mock-server/services/seat-status'
import type { BookingRecord, MockDatabase, ShowRecord } from '@/mock-server/store'
import type { Booking } from '@/types/booking'
import type { Show, ShowWithTheatre } from '@/types/show'
import type { Theatre, TheatreSummary } from '@/types/theatre'

/** Turns stored records into the API response shapes from `src/types`. */

export function findTheatre(db: MockDatabase, theatreId: string): Theatre {
    const theatre = db.theatres.find((item) => item.id === theatreId)
    if (!theatre) throw notFound('Theatre not found.')
    return theatre
}

export function findShow(db: MockDatabase, showId: string): ShowRecord {
    const show = db.shows.find((item) => item.id === showId)
    if (!show) throw notFound('This show does not exist or was removed.')
    return show
}

export function toTheatreSummary(theatre: Theatre): TheatreSummary {
    const { id, name, city, address, screen, totalSeats } = theatre
    return { id, name, city, address, screen, totalSeats }
}

export function toShow(db: MockDatabase, record: ShowRecord, now: Date): Show {
    const theatre = findTheatre(db, record.theatreId)
    const taken =
        getBookedSeatIds(db, record.id).size + getHeldSeatIds(db, record.id, now).size

    return {
        ...record,
        totalSeats: theatre.totalSeats,
        availableSeats: Math.max(0, theatre.totalSeats - taken),
    }
}

export function toShowWithTheatre(
    db: MockDatabase,
    record: ShowRecord,
    now: Date
): ShowWithTheatre {
    return {
        ...toShow(db, record, now),
        theatre: toTheatreSummary(findTheatre(db, record.theatreId)),
    }
}

export function toBooking(db: MockDatabase, record: BookingRecord, now: Date): Booking {
    const show = findShow(db, record.showId)
    const theatre = findTheatre(db, show.theatreId)

    return {
        id: record.id,
        reference: record.reference,
        status: record.status,
        show: toShowWithTheatre(db, show, now),
        seats: describeSeats(theatre, record.seatIds),
        customerName: record.customerName,
        phone: record.phone,
        price: record.price,
        createdAt: record.createdAt,
        cancelledAt: record.cancelledAt,
        refund: record.refund,
        cancellation: getCancellationPolicy(
            show,
            record.status,
            record.seatIds.length,
            record.price.total,
            now
        ),
    }
}
