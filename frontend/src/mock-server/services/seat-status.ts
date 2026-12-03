import type { HoldRecord, MockDatabase } from '@/mock-server/store'
import type { SeatStatus } from '@/types/show'

/*
 * A hold only blocks seats while `expiresAt` is in the future. Expired holds are
 * simply ignored, which is how seats are released "automatically" without any
 * background job. They are kept so the API can answer 410 (expired) instead of
 * 404 (never existed) when a slow user finally presses Confirm.
 */

export function isHoldActive(hold: HoldRecord, now: Date): boolean {
    return hold.expiresAt > now.getTime()
}

export function getBookedSeatIds(db: MockDatabase, showId: string): Set<string> {
    return new Set(
        db.bookings
            .filter(
                (booking) => booking.showId === showId && booking.status === 'CONFIRMED'
            )
            .flatMap((booking) => booking.seatIds)
    )
}

export function getHeldSeatIds(
    db: MockDatabase,
    showId: string,
    now: Date,
    excludeHoldId?: string
): Set<string> {
    return new Set(
        db.holds
            .filter(
                (hold) =>
                    hold.showId === showId &&
                    hold.id !== excludeHoldId &&
                    isHoldActive(hold, now)
            )
            .flatMap((hold) => hold.seatIds)
    )
}

export function getSeatStatusMap(
    db: MockDatabase,
    showId: string,
    allSeatIds: string[],
    now: Date
): Record<string, SeatStatus> {
    const booked = getBookedSeatIds(db, showId)
    const held = getHeldSeatIds(db, showId, now)

    return Object.fromEntries(
        allSeatIds.map((seatId) => {
            if (booked.has(seatId)) return [seatId, 'BOOKED']
            if (held.has(seatId)) return [seatId, 'HELD']
            return [seatId, 'AVAILABLE']
        })
    )
}
