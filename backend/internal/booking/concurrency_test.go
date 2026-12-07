package booking

import (
	"math/rand/v2"
	"sync"
	"testing"
	"time"
)

// runConcurrently starts n goroutines that all call fn at (nearly) the same instant and waits
// for them. The start barrier maximises overlap between the requests.
func runConcurrently(n int, fn func(i int)) {
	var ready, done sync.WaitGroup
	start := make(chan struct{})
	ready.Add(n)
	done.Add(n)
	for i := 0; i < n; i++ {
		go func() {
			defer done.Done()
			ready.Done()
			<-start
			fn(i)
		}()
	}
	ready.Wait()
	close(start)
	done.Wait()
}

// 50 users click the same seat at the same moment: exactly one gets it.
func TestConcurrentHoldsOnSameSeat_ExactlyOneWins(t *testing.T) {
	f := newFixture(t)
	const users = 50

	var mu sync.Mutex
	codes := map[string]int{}
	runConcurrently(users, func(int) {
		_, err := f.service.CreateHold(f.ctx, f.show.ID, CreateHoldRequest{SeatIDs: []string{"A5"}})
		code := "OK"
		if err != nil {
			code = errorCode(err)
		}
		mu.Lock()
		codes[code]++
		mu.Unlock()
	})

	if codes["OK"] != 1 || codes[CodeSeatsUnavailable] != users-1 {
		t.Fatalf("want 1 success and %d SEATS_UNAVAILABLE, got %v", users-1, codes)
	}
}

// Many users grab random overlapping groups of seats. No seat may end up in two holds, a
// failed request must claim nothing (all or nothing), and there must be no deadlock errors.
func TestConcurrentOverlappingSelections_NoSeatSoldTwice(t *testing.T) {
	f := newFixture(t)
	const users = 40
	seats := []string{"A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10"}

	var mu sync.Mutex
	var holds []Hold
	runConcurrently(users, func(i int) {
		r := rand.New(rand.NewPCG(uint64(i), 42))
		picked := make([]string, 0, 3)
		for _, idx := range r.Perm(len(seats))[:3] {
			picked = append(picked, seats[idx])
		}
		hold, err := f.service.CreateHold(f.ctx, f.show.ID, CreateHoldRequest{SeatIDs: picked})
		if err != nil {
			if code := errorCode(err); code != CodeSeatsUnavailable {
				t.Errorf("unexpected error: %s", code) // e.g. a deadlock would show up here
			}
			return
		}
		mu.Lock()
		holds = append(holds, hold)
		mu.Unlock()
	})

	owner := map[string]string{}
	for _, hold := range holds {
		if len(hold.Seats) != 3 {
			t.Fatalf("hold %s has %d seats, want 3 (all or nothing)", hold.ID, len(hold.Seats))
		}
		for _, seat := range hold.Seats {
			if other, taken := owner[seat.Label]; taken {
				t.Fatalf("seat %s is in two holds: %s and %s", seat.Label, other, hold.ID)
			}
			owner[seat.Label] = hold.ID
		}
	}

	// The seat map must agree exactly with the successful holds.
	seatMap, err := f.service.GetSeatMap(f.ctx, f.show.ID)
	if err != nil {
		t.Fatal(err)
	}
	for _, label := range seats {
		_, held := owner[label]
		if got := seatMap.SeatStatus[label]; (got == SeatHeld) != held {
			t.Fatalf("seat %s: status %s, but held by a successful request = %v", label, got, held)
		}
	}
	if len(holds) == 0 {
		t.Fatal("expected at least one successful hold")
	}
}

// A double click on "Confirm" sends the same request twice with the same Idempotency-Key:
// all requests must return the same single booking.
func TestConcurrentConfirmWithSameIdempotencyKey_OneBooking(t *testing.T) {
	f := newFixture(t)
	hold := f.hold("B1", "B2")

	var mu sync.Mutex
	ids := map[string]int{}
	runConcurrently(10, func(int) {
		booking, err := f.service.CreateBooking(f.ctx, CreateBookingRequest{
			HoldID: hold.ID, CustomerName: "Test User", Phone: testPhone,
		}, "same-key")
		if err != nil {
			t.Errorf("unexpected error: %v", err)
			return
		}
		mu.Lock()
		ids[booking.ID]++
		mu.Unlock()
	})

	if len(ids) != 1 {
		t.Fatalf("want every request to return the same booking, got %v", ids)
	}
	var count int
	if err := testPool.QueryRow(f.ctx, `SELECT count(*) FROM bookings`).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 1 {
		t.Fatalf("want 1 booking row, got %d", count)
	}
}

// Two confirms for the same hold without an idempotency key: one books, the other is told the
// hold was already used. The seats are never booked twice.
func TestConcurrentConfirmWithoutKey_OneBooking(t *testing.T) {
	f := newFixture(t)
	hold := f.hold("B3")

	var mu sync.Mutex
	codes := map[string]int{}
	runConcurrently(5, func(int) {
		_, err := f.service.CreateBooking(f.ctx, CreateBookingRequest{
			HoldID: hold.ID, CustomerName: "Test User", Phone: testPhone,
		}, "")
		code := "OK"
		if err != nil {
			code = errorCode(err)
		}
		mu.Lock()
		codes[code]++
		mu.Unlock()
	})

	if codes["OK"] != 1 || codes[CodeNotFound] != 4 {
		t.Fatalf("want 1 success and 4 NOT_FOUND, got %v", codes)
	}
}

// Several cancel requests for the same booking at once: one cancels, the rest are told it is
// already cancelled. The refund is recorded once.
func TestConcurrentCancel_OneSucceeds(t *testing.T) {
	f := newFixture(t)
	booking := f.book(f.hold("A1").ID)

	var mu sync.Mutex
	codes := map[string]int{}
	runConcurrently(10, func(int) {
		_, err := f.service.CancelBooking(f.ctx, booking.ID, CancelBookingRequest{Phone: testPhone})
		code := "OK"
		if err != nil {
			code = errorCode(err)
		}
		mu.Lock()
		codes[code]++
		mu.Unlock()
	})

	if codes["OK"] != 1 || codes[CodeAlreadyCancelled] != 9 {
		t.Fatalf("want 1 success and 9 ALREADY_CANCELLED, got %v", codes)
	}
}

// Two admins schedule clashing shows at the same instant: the exclusion constraint lets only
// one through.
func TestConcurrentOverlappingShows_OneCreated(t *testing.T) {
	f := newFixture(t)
	startsAt := f.clock.Now().Add(48 * time.Hour) // far from the fixture's show

	var mu sync.Mutex
	codes := map[string]int{}
	runConcurrently(10, func(i int) {
		_, err := f.service.CreateShow(f.ctx, CreateShowRequest{
			TheatreID: testTheatreID, MovieTitle: "Clash", Language: "English", Certificate: "U",
			DurationMinutes: 120, Projection: "2D",
			// Each admin picks a slightly different time; all of them overlap each other.
			StartsAt: startsAt.Add(time.Duration(i*10) * time.Minute).Format(time.RFC3339),
		})
		code := "OK"
		if err != nil {
			code = errorCode(err)
		}
		mu.Lock()
		codes[code]++
		mu.Unlock()
	})

	if codes["OK"] != 1 || codes[CodeShowOverlap] != 9 {
		t.Fatalf("want 1 created and 9 SHOW_OVERLAP, got %v", codes)
	}
}
