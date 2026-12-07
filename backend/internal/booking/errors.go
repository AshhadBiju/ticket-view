package booking

import (
	"errors"
	"net/http"

	"github.com/jackc/pgx/v5/pgconn"
)

// Machine-readable error codes. The frontend decides what to show from these, never from the
// message text (see frontend/src/types/api-error.ts).
const (
	CodeValidation         = "VALIDATION_ERROR"
	CodeNotFound           = "NOT_FOUND"
	CodeSeatsUnavailable   = "SEATS_UNAVAILABLE"
	CodeTooManySeats       = "TOO_MANY_SEATS"
	CodeShowStarted        = "SHOW_STARTED"
	CodeHoldExpired        = "HOLD_EXPIRED"
	CodeAlreadyCancelled   = "ALREADY_CANCELLED"
	CodeCancellationClosed = "CANCELLATION_CLOSED"
	CodePhoneMismatch      = "PHONE_MISMATCH"
	CodeShowOverlap        = "SHOW_OVERLAP"
	CodeUnknown            = "UNKNOWN"
)

// ErrorDetails carries extra data for the UI, such as which seats were taken.
type ErrorDetails struct {
	SeatIDs []string          `json:"seatIds,omitempty"`
	Fields  map[string]string `json:"fields,omitempty"`
}

// Error is an expected failure that should reach the user, e.g. "seat already taken".
// The HTTP layer turns it into a JSON error response with Status as the status code.
// Any other error is treated as a bug and becomes a generic 500.
type Error struct {
	Status  int
	Code    string
	Message string
	Details *ErrorDetails
}

func (e *Error) Error() string { return e.Code + ": " + e.Message }

func newError(status int, code, message string) *Error {
	return &Error{Status: status, Code: code, Message: message}
}

func notFound(message string) *Error {
	return newError(http.StatusNotFound, CodeNotFound, message)
}

// validationError is a 422: the request was well formed but its values are not acceptable.
// fields maps a request field name to a message shown next to that form field.
func validationError(message string, fields map[string]string) *Error {
	err := newError(http.StatusUnprocessableEntity, CodeValidation, message)
	if len(fields) > 0 {
		err.Details = &ErrorDetails{Fields: fields}
	}
	return err
}

// PostgreSQL error codes we react to (https://www.postgresql.org/docs/current/errcodes-appendix.html).
const (
	pgUniqueViolation    = "23505"
	pgExclusionViolation = "23P01"
)

// pgErrorCode returns the PostgreSQL error code and constraint name, or "" if err is not a
// database error.
func pgErrorCode(err error) (code, constraint string) {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		return pgErr.Code, pgErr.ConstraintName
	}
	return "", ""
}
