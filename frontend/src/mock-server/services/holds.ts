import { createId } from '@/lib/id'
import { MockApiError, notFound, validationError } from '@/mock-server/errors'
import { RULES } from '@/mock-server/rules'
import { findShow, findTheatre, toShowWithTheatre } from '@/mock-server/services/mappers'
import { calculatePrice, describeSeats } from '@/mock-server/services/pricing'
import {
    getBookedSeatIds,
    getHeldSeatIds,
    isHoldActive,
} from '@/mock-server/services/seat-status'
import { getDb, type HoldRecord, type MockDatabase } from '@/mock-server/store'
import type { Hold } from '@/types/booking'

function toHold(db: MockDatabase, record: HoldRecord, now: Date): Hold {
    const show = findShow(db, record.showId)
    const theatre = findTheatre(db, show.theatreId)
    return {
        id: record.id,
        show: toShowWithTheatre(db, show, now),
        seats: describeSeats(theatre, record.seatIds),
        price: calculatePrice(theatre, show, record.seatIds),
        expiresAt: new Date(record.expiresAt).toISOString(),
        serverTime: now.toISOString(),
    }
}

export function assertShowNotStarted(startsAt: string, now: Date) {
    if (new Date(startsAt) <= now) {
        throw new MockApiError(
            422,
            'SHOW_STARTED',
            'This show has already started. Please pick another show time.'
        )
    }
}

/**
 * Reserves seats for 5 minutes. Fails with 409 and the exact seat ids if any
 * seat was booked or is being held by someone else.
 */
export function createHold(showId: string, rawSeatIds: unknown, now: Date): Hold {
    const db = getDb()
    const show = findShow(db, showId)
    const theatre = findTheatre(db, show.theatreId)
    assertShowNotStarted(show.startsAt, now)

    if (!Array.isArray(rawSeatIds) || rawSeatIds.length === 0) {
        throw validationError('Select at least one seat.')
    }
    const seatIds = [...new Set(rawSeatIds.map(String))]

    if (seatIds.length > RULES.maxSeatsPerBooking) {
        throw new MockApiError(
            422,
            'TOO_MANY_SEATS',
            `You can book up to ${RULES.maxSeatsPerBooking} seats at a time.`
        )
    }

    const validSeatIds = new Set(
        theatre.layout.rows.flatMap((row) => row.seats.map((seat) => seat.id))
    )
    const unknownSeats = seatIds.filter((seatId) => !validSeatIds.has(seatId))
    if (unknownSeats.length > 0) {
        throw validationError(`These seats do not exist: ${unknownSeats.join(', ')}.`)
    }

    const booked = getBookedSeatIds(db, show.id)
    const held = getHeldSeatIds(db, show.id, now)
    const unavailable = seatIds.filter((seatId) => booked.has(seatId) || held.has(seatId))
    if (unavailable.length > 0) {
        throw new MockApiError(
            409,
            'SEATS_UNAVAILABLE',
            `Sorry, ${unavailable.join(', ')} ${unavailable.length === 1 ? 'was' : 'were'} just taken by someone else.`,
            { seatIds: unavailable }
        )
    }

    const hold: HoldRecord = {
        id: createId(),
        showId: show.id,
        seatIds,
        expiresAt: now.getTime() + RULES.holdDurationMs,
    }
    db.holds.push(hold)

    return toHold(db, hold, now)
}

export function findHold(db: MockDatabase, holdId: string, now: Date): HoldRecord {
    const hold = db.holds.find((item) => item.id === holdId)
    if (!hold) {
        throw notFound(
            'This seat reservation was not found. Please select your seats again.'
        )
    }
    if (!isHoldActive(hold, now)) {
        throw new MockApiError(
            410,
            'HOLD_EXPIRED',
            'Your 5 minute seat hold has expired and the seats were released. Please select seats again.'
        )
    }
    return hold
}

export function getHold(holdId: string, now: Date): Hold {
    const db = getDb()
    return toHold(db, findHold(db, holdId, now), now)
}

/** Releases seats early (user went back to change seats). Safe to call twice. */
export function releaseHold(holdId: string) {
    const db = getDb()
    db.holds = db.holds.filter((hold) => hold.id !== holdId)
}
