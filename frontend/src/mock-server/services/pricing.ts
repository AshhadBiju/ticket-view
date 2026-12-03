import { RULES } from '@/mock-server/rules'
import type { ShowRecord } from '@/mock-server/store'
import type { BookedSeat, CancellationPolicy, PriceBreakdown } from '@/types/booking'
import type { Theatre } from '@/types/theatre'

/** Seat details (label, tier, price) for a list of seat ids. */
export function describeSeats(theatre: Theatre, seatIds: string[]): BookedSeat[] {
    const seats = theatre.layout.rows.flatMap((row) => row.seats)
    return seatIds.map((seatId) => {
        const seat = seats.find((item) => item.id === seatId)!
        const tier = theatre.layout.tiers.find((item) => item.id === seat.tierId)!
        return { id: seat.id, label: seat.label, tierName: tier.name, price: tier.price }
    })
}

export function calculatePrice(
    theatre: Theatre,
    show: ShowRecord,
    seatIds: string[]
): PriceBreakdown {
    const tickets = describeSeats(theatre, seatIds).reduce(
        (sum, seat) => sum + seat.price,
        0
    )
    const glassesFee = show.glassesFee * seatIds.length
    return { tickets, glassesFee, total: tickets + glassesFee }
}

/** Whether a booking can be cancelled now and how much would be refunded. */
export function getCancellationPolicy(
    show: ShowRecord,
    status: 'CONFIRMED' | 'CANCELLED',
    seatCount: number,
    total: number,
    now: Date
): CancellationPolicy {
    const cutoff = new Date(
        new Date(show.startsAt).getTime() - RULES.cancellationCutoffMinutes * 60_000
    )
    const processingFee = Math.min(total, RULES.processingFeePerSeat * seatCount)
    const base = {
        cutoffAt: cutoff.toISOString(),
        processingFee,
        refundAmount: total - processingFee,
    }

    if (status === 'CANCELLED') {
        return { ...base, allowed: false, reason: 'This booking is already cancelled.' }
    }
    if (now >= cutoff) {
        return {
            ...base,
            allowed: false,
            reason: `Cancellation closes ${RULES.cancellationCutoffMinutes} minutes before the show starts.`,
        }
    }
    return { ...base, allowed: true }
}
