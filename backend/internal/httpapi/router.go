// Package httpapi is the REST layer: it maps URLs to booking.Service methods and converts
// results and errors to JSON. It contains no business rules.
package httpapi

import (
	"context"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"moviebooking/internal/booking"
)

type API struct {
	service *booking.Service
	db      *pgxpool.Pool
}

// NewRouter returns the HTTP handler for the whole API, with middleware applied.
func NewRouter(service *booking.Service, db *pgxpool.Pool, allowedOrigins []string) http.Handler {
	api := &API{service: service, db: db}
	mux := http.NewServeMux()

	// Go 1.22+ routing: "METHOD /path/{param}". The table below is the whole API contract;
	// it matches frontend/src/mock-server/router.ts.
	mux.HandleFunc("GET /health", api.health)

	mux.HandleFunc("GET /api/theatres", handle(http.StatusOK, api.listTheatres))
	mux.HandleFunc("GET /api/theatres/{theatreId}", handle(http.StatusOK, api.getTheatre))
	mux.HandleFunc("GET /api/theatres/{theatreId}/shows", handle(http.StatusOK, api.listTheatreShows))

	mux.HandleFunc("GET /api/shows/{showId}/seats", handle(http.StatusOK, api.getSeatMap))
	mux.HandleFunc("POST /api/shows/{showId}/holds", handle(http.StatusCreated, api.createHold))

	mux.HandleFunc("GET /api/holds/{holdId}", handle(http.StatusOK, api.getHold))
	mux.HandleFunc("DELETE /api/holds/{holdId}", handle(http.StatusNoContent, api.releaseHold))

	mux.HandleFunc("GET /api/bookings", handle(http.StatusOK, api.listBookings))
	mux.HandleFunc("POST /api/bookings", handle(http.StatusCreated, api.createBooking))
	mux.HandleFunc("GET /api/bookings/{bookingId}", handle(http.StatusOK, api.getBooking))
	mux.HandleFunc("POST /api/bookings/{bookingId}/cancel", handle(http.StatusOK, api.cancelBooking))

	mux.HandleFunc("GET /api/admin/shows", handle(http.StatusOK, api.listAdminShows))
	mux.HandleFunc("POST /api/admin/shows", handle(http.StatusCreated, api.createShow))

	// Anything else is a JSON 404, so the frontend always gets the same error shape.
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, r, &booking.Error{
			Status:  http.StatusNotFound,
			Code:    booking.CodeNotFound,
			Message: "No endpoint for " + r.Method + " " + r.URL.Path + ".",
		})
	})

	// Order matters: the outermost middleware runs first.
	return logRequests(recoverPanics(cors(allowedOrigins, mux)))
}

// health is used by docker-compose's healthcheck and by humans: it checks the database too.
func (a *API) health(w http.ResponseWriter, r *http.Request) {
	if err := a.db.Ping(r.Context()); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "database unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

// ─── Handlers: read the request, call the service, return the result ─────────

func (a *API) listTheatres(r *http.Request) (any, error) {
	return a.service.ListTheatres(r.Context())
}

func (a *API) getTheatre(r *http.Request) (any, error) {
	return a.service.GetTheatre(r.Context(), r.PathValue("theatreId"))
}

func (a *API) listTheatreShows(r *http.Request) (any, error) {
	return a.service.ListTheatreShows(r.Context(), r.PathValue("theatreId"))
}

func (a *API) getSeatMap(r *http.Request) (any, error) {
	return a.service.GetSeatMap(r.Context(), r.PathValue("showId"))
}

func (a *API) createHold(r *http.Request) (any, error) {
	var req booking.CreateHoldRequest
	if err := decodeJSON(r, &req); err != nil {
		return nil, err
	}
	return a.service.CreateHold(writeContext(r), r.PathValue("showId"), req)
}

func (a *API) getHold(r *http.Request) (any, error) {
	return a.service.GetHold(r.Context(), r.PathValue("holdId"))
}

func (a *API) releaseHold(r *http.Request) (any, error) {
	return nil, a.service.ReleaseHold(writeContext(r), r.PathValue("holdId"))
}

func (a *API) listBookings(r *http.Request) (any, error) {
	return a.service.ListBookingsByPhone(r.Context(), r.URL.Query().Get("phone"))
}

func (a *API) createBooking(r *http.Request) (any, error) {
	var req booking.CreateBookingRequest
	if err := decodeJSON(r, &req); err != nil {
		return nil, err
	}
	return a.service.CreateBooking(writeContext(r), req, r.Header.Get("Idempotency-Key"))
}

func (a *API) getBooking(r *http.Request) (any, error) {
	return a.service.GetBooking(r.Context(), r.PathValue("bookingId"))
}

func (a *API) cancelBooking(r *http.Request) (any, error) {
	var req booking.CancelBookingRequest
	if err := decodeJSON(r, &req); err != nil {
		return nil, err
	}
	return a.service.CancelBooking(writeContext(r), r.PathValue("bookingId"), req)
}

func (a *API) listAdminShows(r *http.Request) (any, error) {
	return a.service.ListAdminShows(r.Context(), r.URL.Query().Get("theatreId"))
}

func (a *API) createShow(r *http.Request) (any, error) {
	var req booking.CreateShowRequest
	if err := decodeJSON(r, &req); err != nil {
		return nil, err
	}
	return a.service.CreateShow(writeContext(r), req)
}

// writeContext keeps a write going if the browser disconnects halfway. Otherwise a user who
// closes the tab mid-request could leave us unsure whether the booking was saved; this way the
// transaction always finishes (commit or rollback) and a retry with the same Idempotency-Key
// finds the result.
func writeContext(r *http.Request) context.Context {
	return context.WithoutCancel(r.Context())
}
