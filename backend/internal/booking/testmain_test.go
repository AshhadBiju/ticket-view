package booking

import (
	"context"
	"errors"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"moviebooking/internal/database"
)

// These tests run against a real PostgreSQL, because the guarantees being tested (row locks,
// constraints, transactions) live in the database. Set TEST_DATABASE_URL to run them, e.g.
//
//	docker compose --profile test run --rm backend-tests
//
// or, with `docker compose up db` running and Go installed:
//
//	TEST_DATABASE_URL=postgres://booking:booking@localhost:5433/booking_test?sslmode=disable go test ./...
//
// The database named in the URL is created if needed and wiped before every test.

var testPool *pgxpool.Pool

func TestMain(m *testing.M) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url != "" {
		ctx := context.Background()
		if err := createDatabaseIfMissing(ctx, url); err != nil {
			fmt.Fprintln(os.Stderr, "create test database:", err)
			os.Exit(1)
		}
		pool, err := database.Connect(ctx, url, 30*time.Second)
		if err != nil {
			fmt.Fprintln(os.Stderr, "connect to test database:", err)
			os.Exit(1)
		}
		if err := database.Migrate(ctx, pool); err != nil {
			fmt.Fprintln(os.Stderr, "migrate test database:", err)
			os.Exit(1)
		}
		testPool = pool
	}
	code := m.Run()
	if testPool != nil {
		testPool.Close()
	}
	os.Exit(code)
}

func createDatabaseIfMissing(ctx context.Context, url string) error {
	cfg, err := pgx.ParseConfig(url)
	if err != nil {
		return err
	}
	name := cfg.Database
	cfg.Database = "postgres"

	var conn *pgx.Conn
	for attempt := 0; attempt < 30; attempt++ {
		if conn, err = pgx.ConnectConfig(ctx, cfg); err == nil {
			break
		}
		time.Sleep(time.Second)
	}
	if err != nil {
		return err
	}
	defer conn.Close(ctx)

	var exists bool
	if err := conn.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = $1)`, name).
		Scan(&exists); err != nil || exists {
		return err
	}
	_, err = conn.Exec(ctx, "CREATE DATABASE "+pgx.Identifier{name}.Sanitize())
	return err
}

// ─── Fixture ─────────────────────────────────────────────────────────────────

// fakeClock is a clock the test controls.
type fakeClock struct {
	mu  sync.Mutex
	now time.Time
}

func (c *fakeClock) Now() time.Time {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.now
}

func (c *fakeClock) Advance(d time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.now = c.now.Add(d)
}

type fixture struct {
	t       *testing.T
	ctx     context.Context
	service *Service
	clock   *fakeClock
	show    Show // starts 2 hours after the initial clock time
}

const testTheatreID = "test-hall"

// newFixture wipes the database and creates one theatre with 2 rows (A, B) of 10 seats
// (Silver ₹200 in A, Gold ₹300 in B) and one 2D show.
func newFixture(t *testing.T) *fixture {
	t.Helper()
	if testPool == nil {
		t.Skip("TEST_DATABASE_URL not set; skipping database test")
	}
	ctx := context.Background()

	if _, err := testPool.Exec(ctx, `TRUNCATE theatres RESTART IDENTITY CASCADE`); err != nil {
		t.Fatal(err)
	}
	_, err := testPool.Exec(ctx, `
		INSERT INTO theatres (id, name, city, address, screen_name, screen_format, screen_width_m,
		                      screen_height_m, screen_bottom_edge_m, screen_curve_depth_m,
		                      hall_geometry, layout_columns)
		VALUES ($1, 'Test Hall', 'Testville', '1 Test Road', 'Screen', 'FLAT', 10, 5, 1, 0, '{}', 10)`,
		testTheatreID)
	if err != nil {
		t.Fatal(err)
	}
	_, err = testPool.Exec(ctx, `
		INSERT INTO seat_tiers (theatre_id, id, name, price)
		VALUES ($1, 'silver', 'Silver', 200), ($1, 'gold', 'Gold', 300)`, testTheatreID)
	if err != nil {
		t.Fatal(err)
	}
	_, err = testPool.Exec(ctx, `
		INSERT INTO seats (theatre_id, tier_id, label, row_label, row_position, seat_number, grid_column)
		SELECT $1, CASE r WHEN 'A' THEN 'silver' ELSE 'gold' END, r || n, r,
		       CASE r WHEN 'A' THEN 0 ELSE 1 END, n, n - 1
		FROM unnest(ARRAY['A', 'B']) AS r, generate_series(1, 10) AS n`, testTheatreID)
	if err != nil {
		t.Fatal(err)
	}

	clock := &fakeClock{now: time.Date(2030, 1, 1, 10, 0, 0, 0, time.UTC)}
	f := &fixture{t: t, ctx: ctx, clock: clock, service: New(testPool, clock.Now)}
	f.show = f.createShow(clock.now.Add(2*time.Hour), 120, "2D").Show
	return f
}

func (f *fixture) createShow(startsAt time.Time, durationMinutes int, projection string) ShowWithTheatre {
	f.t.Helper()
	show, err := f.service.CreateShow(f.ctx, CreateShowRequest{
		TheatreID: testTheatreID, MovieTitle: "Test Movie", Language: "English", Certificate: "UA",
		DurationMinutes: durationMinutes, Projection: projection, StartsAt: startsAt.Format(time.RFC3339),
	})
	if err != nil {
		f.t.Fatalf("create show: %v", err)
	}
	return show
}

func (f *fixture) hold(seats ...string) Hold {
	f.t.Helper()
	hold, err := f.service.CreateHold(f.ctx, f.show.ID, CreateHoldRequest{SeatIDs: seats})
	if err != nil {
		f.t.Fatalf("hold %v: %v", seats, err)
	}
	return hold
}

func (f *fixture) book(holdID string) Booking {
	f.t.Helper()
	booking, err := f.service.CreateBooking(f.ctx, CreateBookingRequest{
		HoldID: holdID, CustomerName: "Test User", Phone: testPhone,
	}, "")
	if err != nil {
		f.t.Fatalf("book: %v", err)
	}
	return booking
}

func (f *fixture) seatStatus(label string) string {
	f.t.Helper()
	seatMap, err := f.service.GetSeatMap(f.ctx, f.show.ID)
	if err != nil {
		f.t.Fatal(err)
	}
	return seatMap.SeatStatus[label]
}

const testPhone = "9876500000"

// requireCode fails the test unless err is a *Error with the given code.
func requireCode(t *testing.T, err error, code string) *Error {
	t.Helper()
	var appErr *Error
	if !errors.As(err, &appErr) {
		t.Fatalf("expected error %s, got %v", code, err)
	}
	if appErr.Code != code {
		t.Fatalf("expected error %s, got %s (%s)", code, appErr.Code, appErr.Message)
	}
	return appErr
}

func errorCode(err error) string {
	var appErr *Error
	if errors.As(err, &appErr) {
		return appErr.Code
	}
	return fmt.Sprintf("unexpected: %v", err)
}
