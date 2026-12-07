package booking

import (
	"context"
	"crypto/rand"
	"errors"
	"math/big"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"

	"moviebooking/internal/database"
)

// CreateBooking turns an active hold into a confirmed booking.
//
// idempotencyKey comes from the Idempotency-Key header. If the same key arrives twice (double
// click, or the browser retrying after a dropped connection) the second request returns the
// booking created by the first instead of failing or booking twice.
func (s *Service) CreateBooking(ctx context.Context, req CreateBookingRequest, idempotencyKey string) (Booking, error) {
	now := s.now()
	idempotencyKey = strings.TrimSpace(idempotencyKey)
	if len(idempotencyKey) > 100 {
		return Booking{}, validationError("Idempotency-Key must be 100 characters or less.", nil)
	}

	var bookingID string
	err := database.WithTx(ctx, s.db, func(tx pgx.Tx) error {
		// Lock the hold first. A second "Confirm" for the same hold waits here until the
		// first one has committed, and then sees the hold as already used.
		var hold holdRecord
		var holdErr error
		if strings.TrimSpace(req.HoldID) == "" {
			holdErr = validationError("holdId is required.", nil)
		} else {
			hold, holdErr = loadHoldRecord(ctx, tx, req.HoldID, true)
		}

		// A retry of a request that already succeeded returns the original booking. This is
		// checked after taking the hold lock, so it also sees a booking committed a moment ago
		// by a concurrent request with the same key.
		if idempotencyKey != "" {
			err := tx.QueryRow(ctx, `SELECT id FROM bookings WHERE idempotency_key = $1`, idempotencyKey).Scan(&bookingID)
			if err == nil {
				return nil
			}
			if !errors.Is(err, pgx.ErrNoRows) {
				return err
			}
		}

		if holdErr != nil {
			return holdErr
		}
		if err := hold.checkActive(now); err != nil {
			return err
		}
		name, phone, err := validateCustomer(req.CustomerName, req.Phone)
		if err != nil {
			return err
		}

		var startsAt time.Time
		var glassesFee int
		if err := tx.QueryRow(ctx, `SELECT starts_at, glasses_fee FROM shows WHERE id = $1`, hold.ShowID).
			Scan(&startsAt, &glassesFee); err != nil {
			return err
		}
		if !startsAt.After(now) {
			return showStartedError()
		}

		// Lock the held seats (same fixed order as CreateHold) and read their prices.
		rows, err := tx.Query(ctx, `
			SELECT ss.seat_id, t.name, t.price
			FROM show_seats ss
			JOIN seats s ON s.id = ss.seat_id
			JOIN seat_tiers t ON t.theatre_id = s.theatre_id AND t.id = s.tier_id
			WHERE ss.hold_id = $1 AND ss.booking_id IS NULL
			ORDER BY ss.seat_id
			FOR UPDATE OF ss`, hold.ID)
		if err != nil {
			return err
		}
		type heldSeat struct {
			ID       int64
			TierName string
			Price    int
		}
		seats, err := pgx.CollectRows(rows, pgx.RowToStructByPos[heldSeat])
		if err != nil {
			return err
		}
		// An active hold always still owns its seats (nobody can claim a seat whose hold has
		// not expired). This is a last safety net.
		if len(seats) == 0 {
			return newError(http.StatusConflict, CodeSeatsUnavailable,
				"These seats are no longer reserved for you. Please select seats again.")
		}

		seatIDs := make([]int64, len(seats))
		priced := make([]BookedSeat, len(seats))
		for i, seat := range seats {
			seatIDs[i] = seat.ID
			priced[i] = BookedSeat{TierName: seat.TierName, Price: seat.Price}
		}
		price := calculatePrice(priced, glassesFee)

		bookingID, err = insertBooking(ctx, tx, bookingInsert{
			ShowID:         hold.ShowID,
			HoldID:         hold.ID,
			CustomerName:   name,
			Phone:          phone,
			Price:          price,
			IdempotencyKey: idempotencyKey,
		})
		if err != nil {
			return err
		}

		// Record the seats and their prices permanently, then move them from held to booked.
		if _, err := tx.Exec(ctx, `
			INSERT INTO booking_seats (booking_id, seat_id, tier_name, price)
			SELECT $1, s.id, t.name, t.price
			FROM seats s
			JOIN seat_tiers t ON t.theatre_id = s.theatre_id AND t.id = s.tier_id
			WHERE s.id = ANY($2)`, bookingID, seatIDs); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE show_seats SET booking_id = $1, hold_id = NULL, held_until = NULL
			WHERE show_id = $2 AND seat_id = ANY($3)`, bookingID, hold.ShowID, seatIDs); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, `UPDATE holds SET status = 'CONFIRMED' WHERE id = $1`, hold.ID)
		return err
	})

	// Two requests with the same key but different holds can both get past the check above
	// at the same time. The UNIQUE constraint lets only one insert win; the other returns the
	// winner's booking.
	if code, constraint := pgErrorCode(err); code == pgUniqueViolation && constraint == "bookings_idempotency_key_key" {
		if scanErr := s.db.QueryRow(ctx, `SELECT id FROM bookings WHERE idempotency_key = $1`, idempotencyKey).
			Scan(&bookingID); scanErr == nil {
			err = nil
		}
	}
	if err != nil {
		return Booking{}, err
	}
	return s.GetBooking(ctx, bookingID)
}

// GetBooking returns one booking by id.
func (s *Service) GetBooking(ctx context.Context, bookingID string) (Booking, error) {
	if !isUUID(bookingID) {
		return Booking{}, notFound("Booking not found.")
	}
	bookings, err := loadBookings(ctx, s.db, s.now(), "b.id = $1", bookingID)
	if err != nil {
		return Booking{}, err
	}
	if len(bookings) == 0 {
		return Booking{}, notFound("Booking not found.")
	}
	return bookings[0], nil
}

// ListBookingsByPhone returns every booking made with a phone number, latest show first.
func (s *Service) ListBookingsByPhone(ctx context.Context, phone string) ([]Booking, error) {
	if !IsValidPhone(phone) {
		msg := "Enter a valid 10 digit mobile number."
		return nil, validationError(msg, map[string]string{"phone": msg})
	}
	return loadBookings(ctx, s.db, s.now(), "b.phone = $1", NormalizePhone(phone))
}

// CancelBooking cancels a booking, frees its seats and records the refund.
// The phone number must match the booking; it stands in for real authentication.
func (s *Service) CancelBooking(ctx context.Context, bookingID string, req CancelBookingRequest) (Booking, error) {
	now := s.now()
	if !isUUID(bookingID) {
		return Booking{}, notFound("Booking not found.")
	}

	err := database.WithTx(ctx, s.db, func(tx pgx.Tx) error {
		// Lock the booking so two cancel requests cannot both refund it.
		var phone, status string
		var total int
		var startsAt time.Time
		err := tx.QueryRow(ctx, `
			SELECT b.phone, b.status, b.total_amount, sh.starts_at
			FROM bookings b
			JOIN shows sh ON sh.id = b.show_id
			WHERE b.id = $1
			FOR UPDATE OF b`, bookingID).Scan(&phone, &status, &total, &startsAt)
		if errors.Is(err, pgx.ErrNoRows) {
			return notFound("Booking not found.")
		}
		if err != nil {
			return err
		}

		if NormalizePhone(req.Phone) != phone {
			return newError(http.StatusForbidden, CodePhoneMismatch,
				"This booking belongs to a different phone number.")
		}
		if status == StatusCancelled {
			return newError(http.StatusConflict, CodeAlreadyCancelled, "This booking is already cancelled.")
		}

		var seatCount int
		if err := tx.QueryRow(ctx, `SELECT count(*) FROM booking_seats WHERE booking_id = $1`, bookingID).
			Scan(&seatCount); err != nil {
			return err
		}
		policy := cancellationPolicy(startsAt, status, seatCount, total, now)
		if !policy.Allowed {
			return newError(http.StatusUnprocessableEntity, CodeCancellationClosed, policy.Reason)
		}

		if _, err := tx.Exec(ctx, `
			UPDATE bookings
			SET status = 'CANCELLED', cancelled_at = $2, refund_amount = $3, processing_fee = $4
			WHERE id = $1`, bookingID, now, policy.RefundAmount, policy.ProcessingFee); err != nil {
			return err
		}
		// The seats become available to everyone again.
		_, err = tx.Exec(ctx, `UPDATE show_seats SET booking_id = NULL WHERE booking_id = $1`, bookingID)
		return err
	})
	if err != nil {
		return Booking{}, err
	}
	return s.GetBooking(ctx, bookingID)
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

func validateCustomer(customerName, phone string) (string, string, error) {
	fields := map[string]string{}
	name := strings.Join(strings.Fields(customerName), " ") // trim and collapse inner spaces

	switch length := utf8.RuneCountInString(name); {
	case length < 2:
		fields["customerName"] = "Enter your name."
	case length > 60:
		fields["customerName"] = "Name must be 60 characters or less."
	}
	if !IsValidPhone(phone) {
		fields["phone"] = "Enter a valid 10 digit mobile number."
	}
	if len(fields) > 0 {
		return "", "", validationError("Please check your details.", fields)
	}
	return name, NormalizePhone(phone), nil
}

type bookingInsert struct {
	ShowID         string
	HoldID         string
	CustomerName   string
	Phone          string
	Price          PriceBreakdown
	IdempotencyKey string // empty = none
}

// insertBooking inserts a booking row with a unique short reference and returns its id.
func insertBooking(ctx context.Context, tx pgx.Tx, b bookingInsert) (string, error) {
	// A random 5 character code has ~33 million combinations, so a clash is very unlikely;
	// ON CONFLICT DO NOTHING lets us simply try another code if it happens.
	for attempt := 0; attempt < 5; attempt++ {
		reference := newBookingReference()
		var id string
		err := tx.QueryRow(ctx, `
			INSERT INTO bookings (reference, show_id, hold_id, customer_name, phone,
			                      tickets_amount, glasses_fee_amount, total_amount, idempotency_key)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NULLIF($9, ''))
			ON CONFLICT (reference) DO NOTHING
			RETURNING id`,
			reference, b.ShowID, b.HoldID, b.CustomerName, b.Phone,
			b.Price.Tickets, b.Price.GlassesFee, b.Price.Total, b.IdempotencyKey,
		).Scan(&id)
		if err == nil {
			return id, nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return "", err
		}
	}
	return "", errors.New("could not generate a unique booking reference")
}

// Letters and digits that cannot be confused when read aloud or written down (no 0/O, 1/I).
const referenceAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

// newBookingReference returns a short code such as "BK7F3K2", using a secure random source.
func newBookingReference() string {
	code := make([]byte, 5)
	for i := range code {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(referenceAlphabet))))
		if err != nil {
			panic(err) // the OS random source failing is not something we can recover from
		}
		code[i] = referenceAlphabet[n.Int64()]
	}
	return "BK" + string(code)
}

// loadBookings returns the bookings matching condition (written in this package, never user
// input), latest show first, with their show, theatre and seats. It uses a fixed number of
// queries however many bookings there are.
func loadBookings(ctx context.Context, q querier, now time.Time, condition string, args ...any) ([]Booking, error) {
	rows, err := q.Query(ctx, `
		SELECT b.id, b.reference, b.status, b.show_id, b.customer_name, b.phone,
		       b.tickets_amount, b.glasses_fee_amount, b.total_amount,
		       b.created_at, b.cancelled_at, b.refund_amount, b.processing_fee
		FROM bookings b
		JOIN shows sh ON sh.id = b.show_id
		WHERE `+condition+`
		ORDER BY sh.starts_at DESC, b.created_at DESC`, args...)
	if err != nil {
		return nil, err
	}

	var bookings []Booking
	var showIDs []string
	var bookingIDs []string
	for rows.Next() {
		var b Booking
		var showID string
		var refund, fee *int
		if err := rows.Scan(&b.ID, &b.Reference, &b.Status, &showID, &b.CustomerName, &b.Phone,
			&b.Price.Tickets, &b.Price.GlassesFee, &b.Price.Total,
			&b.CreatedAt, &b.CancelledAt, &refund, &fee); err != nil {
			rows.Close()
			return nil, err
		}
		b.CreatedAt = utc(b.CreatedAt)
		if b.CancelledAt != nil {
			cancelledAt := utc(*b.CancelledAt)
			b.CancelledAt = &cancelledAt
		}
		if refund != nil && fee != nil {
			b.Refund = &Refund{Amount: *refund, ProcessingFee: *fee}
		}
		b.Show.ID = showID
		bookings = append(bookings, b)
		showIDs = append(showIDs, showID)
		bookingIDs = append(bookingIDs, b.ID)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(bookings) == 0 {
		return []Booking{}, nil
	}

	// All shows of these bookings, in one query.
	shows, err := loadShows(ctx, q, now, "sh.id = ANY($2)", showIDs)
	if err != nil {
		return nil, err
	}
	showsWithTheatre, err := withTheatres(ctx, q, shows)
	if err != nil {
		return nil, err
	}
	showByID := make(map[string]ShowWithTheatre, len(showsWithTheatre))
	for _, sh := range showsWithTheatre {
		showByID[sh.ID] = sh
	}

	// All seats of these bookings, in one query.
	seatRows, err := q.Query(ctx, `
		SELECT bs.booking_id, s.label, bs.tier_name, bs.price
		FROM booking_seats bs
		JOIN seats s ON s.id = bs.seat_id
		WHERE bs.booking_id = ANY($1)
		ORDER BY s.row_position, s.seat_number`, bookingIDs)
	if err != nil {
		return nil, err
	}
	seatsByBooking := map[string][]BookedSeat{}
	var bookingID string
	var seat BookedSeat
	if _, err := pgx.ForEachRow(seatRows, []any{&bookingID, &seat.Label, &seat.TierName, &seat.Price}, func() error {
		seat.ID = seat.Label
		seatsByBooking[bookingID] = append(seatsByBooking[bookingID], seat)
		return nil
	}); err != nil {
		return nil, err
	}

	for i := range bookings {
		b := &bookings[i]
		b.Show = showByID[b.Show.ID]
		b.Seats = seatsByBooking[b.ID]
		if b.Seats == nil {
			b.Seats = []BookedSeat{}
		}
		b.Cancellation = cancellationPolicy(b.Show.StartsAt, b.Status, len(b.Seats), b.Price.Total, now)
	}
	return bookings, nil
}
