import { RULES } from '@/mock-server/rules'
import { findShow, findTheatre, toShow } from '@/mock-server/services/mappers'
import { getSeatStatusMap } from '@/mock-server/services/seat-status'
import { getDb } from '@/mock-server/store'
import type { ShowSeatMap } from '@/types/show'

export function getShowSeatMap(showId: string, now: Date): ShowSeatMap {
    const db = getDb()
    const show = findShow(db, showId)
    const theatre = findTheatre(db, show.theatreId)
    const allSeatIds = theatre.layout.rows.flatMap((row) =>
        row.seats.map((seat) => seat.id)
    )

    return {
        show: toShow(db, show, now),
        theatre,
        seatStatus: getSeatStatusMap(db, show.id, allSeatIds, now),
        maxSeatsPerBooking: RULES.maxSeatsPerBooking,
        serverTime: now.toISOString(),
    }
}
