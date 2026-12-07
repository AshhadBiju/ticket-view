package booking

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"

	"moviebooking/internal/database"
)

// CreateHold reserves seats for HoldDuration while the user checks out.
//
// How two users racing for the same seat are kept apart:
//
//  1. Inside one transaction we lock the requested seat rows of this show with
//     SELECT ... FOR UPDATE. If another transaction has already locked one of them, PostgreSQL
//     makes us wait until that transaction commits or rolls back.
//  2. Once we hold the locks, we read each seat's latest state. Nobody else can change these
//     rows until we finish, so "check that it is free" and "claim it" cannot be interleaved
//     with another request.
//  3. If any seat is booked or held by someone else, we roll back and report exactly which
//     seats, so nothing is claimed (all or nothing).
//
// Rows are locked in seat id order. If user A wanted (F7, F8) and user B wanted (F8, F7) and
// each locked their first seat, they would wait for each other forever (a deadlock).
// A fixed order makes that impossible.
func (s *Service) CreateHold(ctx context.Context, showID string, req CreateHoldRequest) (Hold, error) {
	now := s.now()

	labels, err := validateSeatSelection(req.SeatIDs)
	if err != nil {
		return Hold{}, err
	}

	if !isUUID(showID) {
		return Hold{}, notFound("This show does not exist or was removed.")
	}

	var holdID string
	err = database.WithTx(ctx, s.db, func(tx pgx.Tx) error {
		var startsAt time.Time
		err := tx.QueryRow(ctx, `SELECT starts_at FROM shows WHERE id = $1`, showID).Scan(&startsAt)
		if errors.Is(err, pgx.ErrNoRows) {
			return notFound("This show does not exist or was removed.")
		}
		if err != nil {
			return err
		}
		if !startsAt.After(now) {
			return showStartedError()
		}

		// Step 1 and 2: lock the requested seats in a fixed order and read their state.
		rows, err := tx.Query(ctx, `
			SELECT ss.seat_id, s.label,
			       ss.booking_id IS NOT NULL                      AS booked,
			       ss.held_until IS NOT NULL AND ss.held_until > $3 AS held
			FROM show_seats ss
			JOIN seats s ON s.id = ss.seat_id
			WHERE ss.show_id = $1 AND s.label = ANY($2)
			ORDER BY ss.seat_id
			FOR UPDATE OF ss`, showID, labels, now)
		if err != nil {
			return err
		}
		type lockedSeat struct {
			ID     int64
			Label  string
			Booked bool
			Held   bool
		}
		seats, err := pgx.CollectRows(rows, pgx.RowToStructByPos[lockedSeat])
		if err != nil {
			return err
		}

		if len(seats) != len(labels) {
			found := map[string]bool{}
			for _, seat := range seats {
				found[seat.Label] = true
			}
			var unknown []string
			for _, label := range labels {
				if !found[label] {
					unknown = append(unknown, label)
				}
			}
			return validationError(fmt.Sprintf("These seats do not exist: %s.", strings.Join(unknown, ", ")), nil)
		}

		// Step 3: all or nothing.
		var unavailable []string
		seatIDs := make([]int64, len(seats))
		for i, seat := range seats {
			seatIDs[i] = seat.ID
			if seat.Booked || seat.Held {
				unavailable = append(unavailable, seat.Label)
			}
		}
		if len(unavailable) > 0 {
			return seatsUnavailableError(unavailable)
		}

		// Claim the seats. held_until is copied onto each seat row so availability can be
		// checked from the locked row alone.
		expiresAt := now.Add(HoldDuration)
		if err := tx.QueryRow(ctx,
			`INSERT INTO holds (show_id, expires_at) VALUES ($1, $2) RETURNING id`, showID, expiresAt,
		).Scan(&holdID); err != nil {
			return err
		}
		_, err = tx.Exec(ctx, `
			UPDATE show_seats SET hold_id = $1, held_until = $2
			WHERE show_id = $3 AND seat_id = ANY($4)`, holdID, expiresAt, showID, seatIDs)
		return err
	})
	if err != nil {
		return Hold{}, err
	}
	return s.GetHold(ctx, holdID)
}

// GetHold returns an active hold, so the checkout page can show the seats, price and timer.
func (s *Service) GetHold(ctx context.Context, holdID string) (Hold, error) {
	now := s.now()
	h, err := loadHoldRecord(ctx, s.db, holdID, false)
	if err != nil {
		return Hold{}, err
	}
	if err := h.checkActive(now); err != nil {
		return Hold{}, err
	}

	show, err := loadShowWithTheatre(ctx, s.db, now, h.ShowID)
	if err != nil {
		return Hold{}, err
	}
	seats, err := loadSeatsWhere(ctx, s.db, "ss.hold_id = $1", holdID)
	if err != nil {
		return Hold{}, err
	}
	return Hold{
		ID:         h.ID,
		Show:       show,
		Seats:      seats,
		Price:      calculatePrice(seats, show.GlassesFee),
		ExpiresAt:  utc(h.ExpiresAt),
		ServerTime: now,
	}, nil
}

// ReleaseHold gives the seats back early, e.g. when the user goes back to change seats.
// Releasing a hold that is unknown, expired or already released succeeds silently, so the
// browser can safely call it twice.
func (s *Service) ReleaseHold(ctx context.Context, holdID string) error {
	if !isUUID(holdID) {
		return nil
	}
	return database.WithTx(ctx, s.db, func(tx pgx.Tx) error {
		tag, err := tx.Exec(ctx,
			`UPDATE holds SET status = 'RELEASED' WHERE id = $1 AND status = 'ACTIVE'`, holdID)
		if err != nil || tag.RowsAffected() == 0 {
			return err
		}
		_, err = tx.Exec(ctx,
			`UPDATE show_seats SET hold_id = NULL, held_until = NULL WHERE hold_id = $1`, holdID)
		return err
	})
}

type holdRecord struct {
	ID        string
	ShowID    string
	Status    string
	ExpiresAt time.Time
}

// loadHoldRecord reads a hold row. With forUpdate it also locks the row until the transaction
// ends, so two "Confirm" requests for the same hold are processed one at a time.
func loadHoldRecord(ctx context.Context, q querier, holdID string, forUpdate bool) (holdRecord, error) {
	missing := notFound("This seat reservation was not found. Please select your seats again.")
	if !isUUID(holdID) {
		return holdRecord{}, missing
	}
	sql := `SELECT id, show_id, status, expires_at FROM holds WHERE id = $1`
	if forUpdate {
		sql += " FOR UPDATE"
	}
	var h holdRecord
	err := q.QueryRow(ctx, sql, holdID).Scan(&h.ID, &h.ShowID, &h.Status, &h.ExpiresAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return holdRecord{}, missing
	}
	return h, err
}

// checkActive explains why a hold can no longer be used, or returns nil if it can.
func (h holdRecord) checkActive(now time.Time) error {
	switch {
	case h.Status == "CONFIRMED":
		return notFound("This seat reservation was already used for a booking. Check My bookings.")
	case h.Status == "RELEASED":
		return notFound("This seat reservation was cancelled. Please select your seats again.")
	case !h.ExpiresAt.After(now):
		return newError(http.StatusGone, CodeHoldExpired,
			fmt.Sprintf("Your %d minute seat hold has expired and the seats were released. Please select seats again.",
				int(HoldDuration.Minutes())))
	}
	return nil
}

// loadSeatsWhere returns seat labels, tier names and prices for the show_seats rows matching
// condition, front row first. condition is written in this package, never user input.
func loadSeatsWhere(ctx context.Context, q querier, condition string, args ...any) ([]BookedSeat, error) {
	rows, err := q.Query(ctx, `
		SELECT s.label, s.label, t.name, t.price
		FROM show_seats ss
		JOIN seats s ON s.id = ss.seat_id
		JOIN seat_tiers t ON t.theatre_id = s.theatre_id AND t.id = s.tier_id
		WHERE `+condition+`
		ORDER BY s.row_position, s.seat_number`, args...)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[BookedSeat])
}

// validateSeatSelection checks the requested seat ids and removes duplicates.
func validateSeatSelection(raw []string) ([]string, error) {
	labels := make([]string, 0, len(raw))
	seen := make(map[string]bool, len(raw))
	for _, id := range raw {
		id = strings.ToUpper(strings.TrimSpace(id))
		if id != "" && !seen[id] {
			seen[id] = true
			labels = append(labels, id)
		}
	}
	if len(labels) == 0 {
		return nil, validationError("Select at least one seat.", nil)
	}
	if len(labels) > MaxSeatsPerBooking {
		return nil, newError(http.StatusUnprocessableEntity, CodeTooManySeats,
			fmt.Sprintf("You can book up to %d seats at a time.", MaxSeatsPerBooking))
	}
	return labels, nil
}

func seatsUnavailableError(labels []string) *Error {
	verb := "were"
	if len(labels) == 1 {
		verb = "was"
	}
	err := newError(http.StatusConflict, CodeSeatsUnavailable,
		fmt.Sprintf("Sorry, %s %s just taken by someone else. Please pick other seats.", strings.Join(labels, ", "), verb))
	err.Details = &ErrorDetails{SeatIDs: labels}
	return err
}
