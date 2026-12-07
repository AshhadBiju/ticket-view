package booking

import (
	"fmt"
	"time"
)

// calculatePrice adds up the seat prices and the 3D glasses fee for a set of seats.
func calculatePrice(seats []BookedSeat, glassesFeePerSeat int) PriceBreakdown {
	tickets := 0
	for _, seat := range seats {
		tickets += seat.Price
	}
	glassesFee := glassesFeePerSeat * len(seats)
	return PriceBreakdown{Tickets: tickets, GlassesFee: glassesFee, Total: tickets + glassesFee}
}

// cancellationPolicy says whether a booking can be cancelled right now and what the refund
// would be. Bookings can be cancelled until CancellationCutoff before the show; a processing
// fee per seat is kept, never more than the amount paid.
func cancellationPolicy(showStartsAt time.Time, status string, seatCount, total int, now time.Time) CancellationPolicy {
	cutoff := showStartsAt.Add(-CancellationCutoff)
	processingFee := min(total, ProcessingFeePerSeat*seatCount)

	policy := CancellationPolicy{
		CutoffAt:      utc(cutoff),
		ProcessingFee: processingFee,
		RefundAmount:  total - processingFee,
	}

	switch {
	case status == StatusCancelled:
		policy.Reason = "This booking is already cancelled."
	case !now.Before(cutoff):
		policy.Reason = fmt.Sprintf("Cancellation closes %d minutes before the show starts.",
			int(CancellationCutoff.Minutes()))
	default:
		policy.Allowed = true
	}
	return policy
}
