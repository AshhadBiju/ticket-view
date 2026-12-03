import { getColumnCentres, getSeatPosition } from '@/features/seat-view/lib/hall-geometry'
import {
    getViewingMetrics,
    type ViewingMetrics,
} from '@/features/seat-view/lib/viewing-metrics'
import type { Seat, Theatre } from '@/types/theatre'

/** Viewing metrics for every seat in the theatre, keyed by seat id. */
export function getAllSeatMetrics(theatre: Theatre): Map<string, ViewingMetrics> {
    const columnCentres = getColumnCentres(theatre.layout, theatre.geometry)
    const metrics = new Map<string, ViewingMetrics>()

    theatre.layout.rows.forEach((row) =>
        row.seats.forEach((seat) => {
            const position = getSeatPosition(
                seat,
                theatre.layout,
                theatre.geometry,
                columnCentres
            )
            metrics.set(seat.id, getViewingMetrics(position, theatre.screen))
        })
    )
    return metrics
}

/** Highest scoring seat among the given ones; ties go to the seat closest to the centre. */
export function findBestSeat(
    seats: Seat[],
    metrics: Map<string, ViewingMetrics>
): Seat | undefined {
    return seats.reduce<Seat | undefined>((best, seat) => {
        if (!best) return seat
        const a = metrics.get(seat.id)!
        const b = metrics.get(best.id)!
        if (a.score !== b.score) return a.score > b.score ? seat : best
        return a.offCentreDeg < b.offCentreDeg ? seat : best
    }, undefined)
}
