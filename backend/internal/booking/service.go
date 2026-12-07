// Package booking holds the business logic: theatres, shows, seat holds, bookings and the
// admin flows. Each exported method on Service is one API operation.
//
// The rule for concurrency is simple: anything that changes seats runs in one database
// transaction and first locks the seat rows it will change (SELECT ... FOR UPDATE). Two
// requests that want the same seat are therefore processed one after the other, and the
// second one sees the first one's result.
package booking

import (
	"context"
	"regexp"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Service struct {
	db    *pgxpool.Pool
	clock func() time.Time
}

// New creates the service. clock returns the current time; pass time.Now in production.
// Tests pass a fake clock so they can jump past a hold's expiry without waiting 5 minutes.
func New(db *pgxpool.Pool, clock func() time.Time) *Service {
	return &Service{db: db, clock: clock}
}

// now is the time used for every rule check in a request. It is passed to SQL as a parameter
// instead of using PostgreSQL's now(), so Go code and SQL always agree on "now" and tests can
// control it. Rounded to microseconds, the precision PostgreSQL stores.
func (s *Service) now() time.Time {
	return s.clock().UTC().Truncate(time.Microsecond)
}

// querier is satisfied by both the connection pool and a transaction, so read helpers can be
// used inside or outside a transaction.
type querier interface {
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

var uuidPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

// isUUID reports whether id can be a show, hold or booking id. Checking first means a
// malformed id in a URL gets a clean 404 instead of a database type error.
func isUUID(id string) bool { return uuidPattern.MatchString(id) }

func utc(t time.Time) time.Time { return t.UTC() }
