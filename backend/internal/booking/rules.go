package booking

import "time"

// Business rules. The frontend shows the same values (frontend/src/config/site.ts), but the
// backend is the one that enforces them.
const (
	// Seats stay reserved for this long while the user checks out.
	HoldDuration = 5 * time.Minute

	// Most seats one booking may contain (BookMyShow and District also cap at 10).
	MaxSeatsPerBooking = 10

	// Cancellation is accepted until this long before the show starts.
	CancellationCutoff = 20 * time.Minute

	// Kept from the refund for each cancelled seat.
	ProcessingFeePerSeat = 25

	// Charged per seat for 3D shows.
	GlassesFeePerSeat = 30

	// Cleaning time required between two shows on the same screen.
	CleaningBuffer = 15 * time.Minute

	// Limits for shows created by the admin.
	MinShowDurationMinutes = 30
	MaxShowDurationMinutes = 300
)

// Censor certificates accepted for a show. Must match the CHECK constraint on shows.certificate.
var Certificates = []string{"U", "UA", "UA 7+", "UA 13+", "UA 16+", "A"}
