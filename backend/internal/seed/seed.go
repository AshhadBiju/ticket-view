// Package seed fills the database with demo theatres and shows, so the app can be used as
// soon as it starts.
//
// It is safe to run on every startup and repeatedly while the app runs:
//   - theatres are inserted only if they do not exist yet;
//   - the next SeedDays days of shows are topped up. A slot that is already taken is skipped
//     automatically, because the shows_no_overlap constraint rejects the duplicate and
//     ON CONFLICT DO NOTHING ignores it. So there are always upcoming shows to book,
//     whichever day the app is started on.
package seed

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"hash/fnv"
	"log/slog"
	"math/rand/v2"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"moviebooking/internal/booking"
)

// All theatres are in India; show times are planned in IST (UTC+5:30, no daylight saving).
var ist = time.FixedZone("IST", 5*60*60+30*60)

const seedLockID = 727_002

// Phone and reference of the ready-made demo booking, for trying "My bookings" and cancelling.
const (
	DemoPhone     = "9876543210"
	demoReference = "BKDEMO1"
)

// Run inserts the theatres and tops up the upcoming shows.
func Run(ctx context.Context, pool *pgxpool.Pool, now time.Time) error {
	conn, err := pool.Acquire(ctx)
	if err != nil {
		return err
	}
	defer conn.Release()

	// Only one backend process seeds at a time.
	if _, err := conn.Exec(ctx, "SELECT pg_advisory_lock($1)", seedLockID); err != nil {
		return err
	}
	defer func() { _, _ = conn.Exec(context.Background(), "SELECT pg_advisory_unlock($1)", seedLockID) }()

	return pgx.BeginFunc(ctx, conn, func(tx pgx.Tx) error {
		for _, t := range Theatres {
			if err := insertTheatre(ctx, tx, t); err != nil {
				return fmt.Errorf("seed theatre %s: %w", t.ID, err)
			}
		}
		created := 0
		for i, t := range Theatres {
			n, err := topUpShows(ctx, tx, i, t, now)
			if err != nil {
				return fmt.Errorf("seed shows for %s: %w", t.ID, err)
			}
			created += n
		}
		if err := ensureDemoBooking(ctx, tx, now); err != nil {
			return fmt.Errorf("seed demo booking: %w", err)
		}
		if created > 0 {
			slog.Info("seeded shows", "count", created)
		}
		return nil
	})
}

// RunPeriodically re-runs Run every interval until ctx is cancelled, so a server left running
// for days still has a week of shows ahead.
func RunPeriodically(ctx context.Context, pool *pgxpool.Pool, interval time.Duration) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if err := Run(ctx, pool, time.Now()); err != nil && !errors.Is(err, context.Canceled) {
				slog.Error("periodic seed failed", "error", err)
			}
		}
	}
}

func insertTheatre(ctx context.Context, tx pgx.Tx, t Theatre) error {
	seats, columns := t.Layout.Build()
	geometry, err := json.Marshal(t.Geometry)
	if err != nil {
		return err
	}

	tag, err := tx.Exec(ctx, `
		INSERT INTO theatres (id, name, city, address, screen_name, screen_format, screen_width_m,
		                      screen_height_m, screen_bottom_edge_m, screen_curve_depth_m,
		                      hall_geometry, layout_columns)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		ON CONFLICT (id) DO NOTHING`,
		t.ID, t.Name, t.City, t.Address, t.Screen.Name, t.Screen.Format, t.Screen.WidthM,
		t.Screen.HeightM, t.Screen.BottomEdgeM, t.Screen.CurveDepthM, geometry, columns)
	if err != nil || tag.RowsAffected() == 0 {
		return err // already seeded earlier
	}

	for _, tier := range t.Layout.Tiers {
		if _, err := tx.Exec(ctx,
			`INSERT INTO seat_tiers (theatre_id, id, name, price) VALUES ($1, $2, $3, $4)`,
			t.ID, tier.ID, tier.Name, tier.Price); err != nil {
			return err
		}
	}

	// All seats in one statement: unnest turns parallel arrays into rows.
	n := len(seats)
	labels, rowLabels, tierIDs := make([]string, n), make([]string, n), make([]string, n)
	rowPositions, numbers, gridColumns := make([]int32, n), make([]int32, n), make([]int32, n)
	for i, s := range seats {
		labels[i], rowLabels[i], tierIDs[i] = s.Label, s.RowLabel, s.TierID
		rowPositions[i], numbers[i], gridColumns[i] = int32(s.RowPosition), int32(s.Number), int32(s.Column)
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO seats (theatre_id, label, row_label, row_position, seat_number, grid_column, tier_id)
		SELECT $1, * FROM unnest($2::text[], $3::text[], $4::smallint[], $5::smallint[], $6::smallint[], $7::text[])`,
		t.ID, labels, rowLabels, rowPositions, numbers, gridColumns, tierIDs)
	return err
}

type seatInfo struct {
	ID       int64
	Label    string
	TierName string
	Price    int
}

func loadSeats(ctx context.Context, tx pgx.Tx, theatreID string) ([]seatInfo, error) {
	rows, err := tx.Query(ctx, `
		SELECT s.id, s.label, t.name, t.price
		FROM seats s
		JOIN seat_tiers t ON t.theatre_id = s.theatre_id AND t.id = s.tier_id
		WHERE s.theatre_id = $1
		ORDER BY s.row_position, s.seat_number`, theatreID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[seatInfo])
}

// topUpShows creates the daily shows for the next SeedDays days that do not exist yet, each
// partly sold by the "box office" so seat maps look realistic. Returns how many were created.
func topUpShows(ctx context.Context, tx pgx.Tx, theatreIndex int, t Theatre, now time.Time) (int, error) {
	seats, err := loadSeats(ctx, tx, t.ID)
	if err != nil {
		return 0, err
	}

	today := now.In(ist)
	created := 0
	for day := 0; day < SeedDays; day++ {
		date := time.Date(today.Year(), today.Month(), today.Day()+day, 0, 0, 0, 0, ist)

		for slot, clock := range DailyStartTimes {
			var hour, minute int
			if _, err := fmt.Sscanf(clock, "%d:%d", &hour, &minute); err != nil {
				return created, err
			}
			startsAt := date.Add(time.Duration(hour)*time.Hour + time.Duration(minute)*time.Minute)

			// Rotate films so each theatre and day has a different line-up (same as the mock).
			movie := Movies[(theatreIndex+slot+day)%len(Movies)]
			endsAt := startsAt.Add(time.Duration(movie.DurationMinutes) * time.Minute)
			projection, glassesFee := "2D", 0
			if movie.Is3D {
				projection, glassesFee = "3D", booking.GlassesFeePerSeat
			}

			var showID string
			err := tx.QueryRow(ctx, `
				INSERT INTO shows (theatre_id, movie_title, language, certificate, duration_minutes,
				                   projection, glasses_fee, starts_at, ends_at, screen_free_at)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
				ON CONFLICT DO NOTHING
				RETURNING id`,
				t.ID, movie.Title, movie.Language, movie.Certificate, movie.DurationMinutes,
				projection, glassesFee, startsAt, endsAt, endsAt.Add(booking.CleaningBuffer),
			).Scan(&showID)
			if errors.Is(err, pgx.ErrNoRows) {
				continue // this slot is already taken
			}
			if err != nil {
				return created, err
			}

			if _, err := tx.Exec(ctx, `
				INSERT INTO show_seats (show_id, seat_id)
				SELECT $1, id FROM seats WHERE theatre_id = $2`, showID, t.ID); err != nil {
				return created, err
			}

			// Deterministic "random" fill based on theatre, date and time, between 10% and 65%.
			random := newRandom(fmt.Sprintf("%s|%s|%s", t.ID, date.Format(time.DateOnly), clock))
			fillRate := 0.1 + random.Float64()*0.55
			var sold []seatInfo
			for _, seat := range seats {
				if random.Float64() < fillRate {
					sold = append(sold, seat)
				}
			}
			if err := insertBoxOfficeBooking(ctx, tx, showID, glassesFee, sold); err != nil {
				return created, err
			}
			created++
		}
	}
	return created, nil
}

func newRandom(seedText string) *rand.Rand {
	h := fnv.New64a()
	h.Write([]byte(seedText))
	sum := h.Sum64()
	return rand.New(rand.NewPCG(sum, sum>>1|1))
}

// insertBoxOfficeBooking records seats sold at the counter as one booking.
func insertBoxOfficeBooking(ctx context.Context, tx pgx.Tx, showID string, glassesFee int, seats []seatInfo) error {
	return insertSeedBooking(ctx, tx, seedBooking{
		Reference:    "BOX" + showID[:8],
		ShowID:       showID,
		CustomerName: "Box office",
		Phone:        "0000000000", // not a valid mobile number, so it never shows up in "My bookings"
		GlassesFee:   glassesFee,
		Seats:        seats,
	})
}

// ensureDemoBooking creates a booking for DemoPhone on a show more than a day away, once.
func ensureDemoBooking(ctx context.Context, tx pgx.Tx, now time.Time) error {
	var exists bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM bookings WHERE reference = $1)`, demoReference).
		Scan(&exists); err != nil || exists {
		return err
	}

	const theatreID = "grand-palladium-bengaluru"
	var showID string
	var glassesFee int
	err := tx.QueryRow(ctx, `
		SELECT id, glasses_fee FROM shows
		WHERE theatre_id = $1 AND starts_at > $2
		ORDER BY starts_at LIMIT 1`, theatreID, now.Add(24*time.Hour)).Scan(&showID, &glassesFee)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}

	// Two free seats in row G.
	rows, err := tx.Query(ctx, `
		SELECT s.id, s.label, t.name, t.price
		FROM show_seats ss
		JOIN seats s ON s.id = ss.seat_id
		JOIN seat_tiers t ON t.theatre_id = s.theatre_id AND t.id = s.tier_id
		WHERE ss.show_id = $1 AND s.row_label = 'G' AND ss.booking_id IS NULL AND ss.hold_id IS NULL
		ORDER BY s.seat_number LIMIT 2`, showID)
	if err != nil {
		return err
	}
	seats, err := pgx.CollectRows(rows, pgx.RowToStructByPos[seatInfo])
	if err != nil || len(seats) == 0 {
		return err
	}

	return insertSeedBooking(ctx, tx, seedBooking{
		Reference:    demoReference,
		ShowID:       showID,
		CustomerName: "Demo Customer",
		Phone:        DemoPhone,
		GlassesFee:   glassesFee,
		Seats:        seats,
	})
}

type seedBooking struct {
	Reference    string
	ShowID       string
	CustomerName string
	Phone        string
	GlassesFee   int
	Seats        []seatInfo
}

// insertSeedBooking writes a confirmed booking, its seats, and marks the seats booked, in one
// statement (data-modifying CTEs all run together).
func insertSeedBooking(ctx context.Context, tx pgx.Tx, b seedBooking) error {
	if len(b.Seats) == 0 {
		return nil
	}
	n := len(b.Seats)
	seatIDs, tierNames, prices := make([]int64, n), make([]string, n), make([]int32, n)
	tickets := 0
	for i, s := range b.Seats {
		seatIDs[i], tierNames[i], prices[i] = s.ID, s.TierName, int32(s.Price)
		tickets += s.Price
	}
	glasses := b.GlassesFee * n

	_, err := tx.Exec(ctx, `
		WITH new_booking AS (
			INSERT INTO bookings (reference, show_id, customer_name, phone,
			                      tickets_amount, glasses_fee_amount, total_amount)
			VALUES ($1, $2, $3, $4, $5, $6, $7)
			RETURNING id
		), new_seats AS (
			INSERT INTO booking_seats (booking_id, seat_id, tier_name, price)
			SELECT new_booking.id, x.seat_id, x.tier_name, x.price
			FROM new_booking, unnest($8::bigint[], $9::text[], $10::int[]) AS x(seat_id, tier_name, price)
		)
		UPDATE show_seats SET booking_id = (SELECT id FROM new_booking)
		WHERE show_id = $2 AND seat_id = ANY($8)`,
		b.Reference, b.ShowID, b.CustomerName, b.Phone, tickets, glasses, tickets+glasses,
		seatIDs, tierNames, prices)
	return err
}
