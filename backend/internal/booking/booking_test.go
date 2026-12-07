package booking

import (
	"testing"
	"time"
)

func TestBookAndCancel_FreesSeatsAndRefundsMinusFee(t *testing.T) {
	f := newFixture(t)

	hold := f.hold("A1", "B1")
	if hold.Price.Total != 500 { // Silver 200 + Gold 300
		t.Fatalf("hold total = %d, want 500", hold.Price.Total)
	}
	if got := f.seatStatus("A1"); got != SeatHeld {
		t.Fatalf("A1 after hold = %s, want HELD", got)
	}

	booking := f.book(hold.ID)
	if booking.Status != StatusConfirmed || len(booking.Seats) != 2 || booking.Price.Total != 500 {
		t.Fatalf("unexpected booking: %+v", booking)
	}
	if got := f.seatStatus("A1"); got != SeatBooked {
		t.Fatalf("A1 after booking = %s, want BOOKED", got)
	}

	// Phone typed differently still matches.
	cancelled, err := f.service.CancelBooking(f.ctx, booking.ID, CancelBookingRequest{Phone: "+91 98765 00000"})
	if err != nil {
		t.Fatal(err)
	}
	if cancelled.Status != StatusCancelled || cancelled.Refund == nil ||
		cancelled.Refund.Amount != 450 || cancelled.Refund.ProcessingFee != 50 {
		t.Fatalf("unexpected cancellation: %+v refund=%+v", cancelled, cancelled.Refund)
	}
	if len(cancelled.Seats) != 2 {
		t.Fatalf("cancelled booking should still list its seats, got %d", len(cancelled.Seats))
	}
	if got := f.seatStatus("A1"); got != SeatAvailable {
		t.Fatalf("A1 after cancel = %s, want AVAILABLE", got)
	}

	// Someone else can now book the freed seat.
	f.book(f.hold("A1").ID)
}

func TestHoldExpiresAfterFiveMinutes(t *testing.T) {
	f := newFixture(t)
	first := f.hold("A2")

	// Just before expiry the seat is still blocked.
	f.clock.Advance(HoldDuration - time.Second)
	_, err := f.service.CreateHold(f.ctx, f.show.ID, CreateHoldRequest{SeatIDs: []string{"A2"}})
	requireCode(t, err, CodeSeatsUnavailable)

	// After expiry the seat is free again, without any background job.
	f.clock.Advance(2 * time.Second)
	if got := f.seatStatus("A2"); got != SeatAvailable {
		t.Fatalf("A2 after expiry = %s, want AVAILABLE", got)
	}
	second := f.hold("A2")

	// The slow first user gets a clear "expired" error, not someone else's seat.
	_, err = f.service.GetHold(f.ctx, first.ID)
	requireCode(t, err, CodeHoldExpired)
	_, err = f.service.CreateBooking(f.ctx, CreateBookingRequest{
		HoldID: first.ID, CustomerName: "Slow User", Phone: testPhone,
	}, "")
	requireCode(t, err, CodeHoldExpired)

	// The second user's booking goes through.
	f.book(second.ID)
}

func TestReleaseHold_FreesSeatsAndIsSafeToRepeat(t *testing.T) {
	f := newFixture(t)
	hold := f.hold("A3", "A4")

	for i := 0; i < 2; i++ {
		if err := f.service.ReleaseHold(f.ctx, hold.ID); err != nil {
			t.Fatal(err)
		}
	}
	if got := f.seatStatus("A3"); got != SeatAvailable {
		t.Fatalf("A3 after release = %s, want AVAILABLE", got)
	}
	_, err := f.service.CreateBooking(f.ctx, CreateBookingRequest{
		HoldID: hold.ID, CustomerName: "Test User", Phone: testPhone,
	}, "")
	requireCode(t, err, CodeNotFound)
}

func TestSeatSelectionValidation(t *testing.T) {
	f := newFixture(t)

	cases := []struct {
		name  string
		seats []string
		code  string
	}{
		{"no seats", []string{}, CodeValidation},
		{"blank seat ids", []string{" ", ""}, CodeValidation},
		{"unknown seat", []string{"A1", "Z99"}, CodeValidation},
		{"too many seats", []string{"A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10", "B1"}, CodeTooManySeats},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			_, err := f.service.CreateHold(f.ctx, f.show.ID, CreateHoldRequest{SeatIDs: tc.seats})
			requireCode(t, err, tc.code)
		})
	}

	// Duplicates (in any letter case) are merged, not rejected.
	hold := f.hold("B5", "b5", "B5")
	if len(hold.Seats) != 1 {
		t.Fatalf("duplicate seats: got %d seats, want 1", len(hold.Seats))
	}

	_, err := f.service.CreateHold(f.ctx, "00000000-0000-0000-0000-000000000000", CreateHoldRequest{SeatIDs: []string{"A1"}})
	requireCode(t, err, CodeNotFound)
	_, err = f.service.CreateHold(f.ctx, "not-a-uuid", CreateHoldRequest{SeatIDs: []string{"A1"}})
	requireCode(t, err, CodeNotFound)
}

func TestBookedSeatCannotBeHeld(t *testing.T) {
	f := newFixture(t)
	f.book(f.hold("A6").ID)

	_, err := f.service.CreateHold(f.ctx, f.show.ID, CreateHoldRequest{SeatIDs: []string{"A7", "A6"}})
	appErr := requireCode(t, err, CodeSeatsUnavailable)
	if appErr.Details == nil || len(appErr.Details.SeatIDs) != 1 || appErr.Details.SeatIDs[0] != "A6" {
		t.Fatalf("details should name exactly the taken seat A6, got %+v", appErr.Details)
	}
	// All or nothing: A7 was not claimed by the failed request.
	if got := f.seatStatus("A7"); got != SeatAvailable {
		t.Fatalf("A7 = %s, want AVAILABLE", got)
	}
}

func TestShowStarted_BlocksHoldsAndBookings(t *testing.T) {
	f := newFixture(t)

	// A hold made 2 minutes before the show is still active when the show starts, but the
	// booking must be refused.
	f.clock.Advance(2*time.Hour - 2*time.Minute)
	hold := f.hold("B9")
	f.clock.Advance(3 * time.Minute)

	_, err := f.service.CreateBooking(f.ctx, CreateBookingRequest{
		HoldID: hold.ID, CustomerName: "Late User", Phone: testPhone,
	}, "")
	requireCode(t, err, CodeShowStarted)

	_, err = f.service.CreateHold(f.ctx, f.show.ID, CreateHoldRequest{SeatIDs: []string{"B10"}})
	requireCode(t, err, CodeShowStarted)
}

func TestCustomerValidation(t *testing.T) {
	f := newFixture(t)
	hold := f.hold("A8")

	_, err := f.service.CreateBooking(f.ctx, CreateBookingRequest{HoldID: hold.ID, CustomerName: " A ", Phone: "12345"}, "")
	appErr := requireCode(t, err, CodeValidation)
	if appErr.Details == nil || appErr.Details.Fields["customerName"] == "" || appErr.Details.Fields["phone"] == "" {
		t.Fatalf("expected field errors for name and phone, got %+v", appErr.Details)
	}

	_, err = f.service.CreateBooking(f.ctx, CreateBookingRequest{CustomerName: "Test User", Phone: testPhone}, "")
	requireCode(t, err, CodeValidation)
}

func TestCancellationRules(t *testing.T) {
	f := newFixture(t)
	booking := f.book(f.hold("A9").ID)

	_, err := f.service.CancelBooking(f.ctx, booking.ID, CancelBookingRequest{Phone: "9999999999"})
	requireCode(t, err, CodePhoneMismatch)

	_, err = f.service.CancelBooking(f.ctx, "00000000-0000-0000-0000-000000000000", CancelBookingRequest{Phone: testPhone})
	requireCode(t, err, CodeNotFound)

	// Show starts in 2 hours; cancellation closes 20 minutes before.
	f.clock.Advance(2*time.Hour - CancellationCutoff)
	_, err = f.service.CancelBooking(f.ctx, booking.ID, CancelBookingRequest{Phone: testPhone})
	requireCode(t, err, CodeCancellationClosed)

	got, err := f.service.GetBooking(f.ctx, booking.ID)
	if err != nil {
		t.Fatal(err)
	}
	if got.Cancellation.Allowed || got.Status != StatusConfirmed {
		t.Fatalf("booking should be confirmed and no longer cancellable: %+v", got.Cancellation)
	}
}

func TestListBookingsByPhone(t *testing.T) {
	f := newFixture(t)
	f.book(f.hold("B6").ID)

	bookings, err := f.service.ListBookingsByPhone(f.ctx, "098765 00000")
	if err != nil {
		t.Fatal(err)
	}
	if len(bookings) != 1 || bookings[0].Show.Theatre.ID != testTheatreID {
		t.Fatalf("unexpected bookings: %+v", bookings)
	}

	none, err := f.service.ListBookingsByPhone(f.ctx, "9123456789")
	if err != nil || len(none) != 0 {
		t.Fatalf("want empty list, got %v, %v", none, err)
	}

	_, err = f.service.ListBookingsByPhone(f.ctx, "123")
	requireCode(t, err, CodeValidation)
}

func TestCreateShow_EnforcesCleaningGap(t *testing.T) {
	f := newFixture(t)
	// The fixture show runs 12:00 to 14:00 UTC; the screen is free from 14:15.
	base := f.show.EndsAt

	_, err := f.service.CreateShow(f.ctx, CreateShowRequest{
		TheatreID: testTheatreID, MovieTitle: "Too Soon", Language: "English", Certificate: "U",
		DurationMinutes: 90, Projection: "2D", StartsAt: base.Add(10 * time.Minute).Format(time.RFC3339),
	})
	requireCode(t, err, CodeShowOverlap)

	show := f.createShow(base.Add(CleaningBuffer), 90, "3D")
	if show.GlassesFee != GlassesFeePerSeat || show.AvailableSeats != 20 {
		t.Fatalf("unexpected show: %+v", show.Show)
	}
}

func TestCreateShow_Validation(t *testing.T) {
	f := newFixture(t)

	_, err := f.service.CreateShow(f.ctx, CreateShowRequest{
		TheatreID: testTheatreID, MovieTitle: "", Language: "", Certificate: "R",
		DurationMinutes: 10, Projection: "4D", StartsAt: f.clock.Now().Add(-time.Hour).Format(time.RFC3339),
	})
	appErr := requireCode(t, err, CodeValidation)
	for _, field := range []string{"movieTitle", "language", "certificate", "durationMinutes", "projection", "startsAt"} {
		if appErr.Details.Fields[field] == "" {
			t.Errorf("expected a field error for %s", field)
		}
	}

	_, err = f.service.CreateShow(f.ctx, CreateShowRequest{
		TheatreID: "nowhere", MovieTitle: "X", Language: "English", Certificate: "U",
		DurationMinutes: 90, Projection: "2D", StartsAt: f.clock.Now().Add(time.Hour).Format(time.RFC3339),
	})
	requireCode(t, err, CodeNotFound)
}

// ─── Pure logic, no database needed ──────────────────────────────────────────

func TestNormalizePhone(t *testing.T) {
	cases := map[string]string{
		"9876543210":      "9876543210",
		"+91 98765 43210": "9876543210",
		"098765-43210":    "9876543210",
		"91 9876543210":   "9876543210",
		"(987) 654-3210":  "9876543210",
		"12345":           "12345",
	}
	for input, want := range cases {
		if got := NormalizePhone(input); got != want {
			t.Errorf("NormalizePhone(%q) = %q, want %q", input, got, want)
		}
	}
	if IsValidPhone("5876543210") {
		t.Error("numbers starting with 5 are not Indian mobile numbers")
	}
}

func TestCancellationPolicy(t *testing.T) {
	start := time.Date(2030, 1, 1, 18, 0, 0, 0, time.UTC)

	open := cancellationPolicy(start, StatusConfirmed, 2, 600, start.Add(-21*time.Minute))
	if !open.Allowed || open.ProcessingFee != 50 || open.RefundAmount != 550 {
		t.Errorf("before cutoff: %+v", open)
	}

	closed := cancellationPolicy(start, StatusConfirmed, 2, 600, start.Add(-20*time.Minute))
	if closed.Allowed || closed.Reason == "" {
		t.Errorf("at cutoff should be closed: %+v", closed)
	}

	// The fee never exceeds what was paid.
	cheap := cancellationPolicy(start, StatusConfirmed, 2, 30, start.Add(-time.Hour))
	if cheap.ProcessingFee != 30 || cheap.RefundAmount != 0 {
		t.Errorf("fee capped at total: %+v", cheap)
	}
}
