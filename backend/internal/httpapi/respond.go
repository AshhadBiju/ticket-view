package httpapi

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"

	"moviebooking/internal/booking"
)

// handlerFunc is what every endpoint implements: return a value to send as JSON, or an error.
type handlerFunc func(r *http.Request) (any, error)

// handle adapts a handlerFunc to net/http. A *booking.Error keeps its own status code and is
// shown to the user; any other error is unexpected, gets logged, and becomes a generic 500 so
// internal details never leak to the browser.
func handle(successStatus int, fn handlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		result, err := fn(r)
		if err != nil {
			writeError(w, r, err)
			return
		}
		if successStatus == http.StatusNoContent {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		writeJSON(w, successStatus, result)
	}
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store") // seat availability must never be cached
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		slog.Warn("write response", "error", err)
	}
}

// errorBody is the shape of every error response: { "error": { code, message, details } }.
type errorBody struct {
	Error struct {
		Code    string                `json:"code"`
		Message string                `json:"message"`
		Details *booking.ErrorDetails `json:"details,omitempty"`
	} `json:"error"`
}

func writeError(w http.ResponseWriter, r *http.Request, err error) {
	var appErr *booking.Error
	if !errors.As(err, &appErr) {
		slog.Error("unexpected error", "method", r.Method, "path", r.URL.Path, "error", err)
		appErr = &booking.Error{
			Status:  http.StatusInternalServerError,
			Code:    booking.CodeUnknown,
			Message: "Something went wrong on our side. Please try again.",
		}
	}
	var body errorBody
	body.Error.Code = appErr.Code
	body.Error.Message = appErr.Message
	body.Error.Details = appErr.Details
	writeJSON(w, appErr.Status, body)
}

// Largest request body we accept. Real requests are well under 1 KB.
const maxBodyBytes = 64 << 10

// decodeJSON reads a JSON request body into dst. An empty body counts as {} so the service
// can report which fields are missing.
func decodeJSON(r *http.Request, dst any) error {
	if ct := r.Header.Get("Content-Type"); ct != "" && !strings.HasPrefix(ct, "application/json") {
		return &booking.Error{Status: http.StatusUnsupportedMediaType, Code: booking.CodeValidation,
			Message: "Send the request body as JSON (Content-Type: application/json)."}
	}

	decoder := json.NewDecoder(io.LimitReader(r.Body, maxBodyBytes+1))
	err := decoder.Decode(dst)
	if errors.Is(err, io.EOF) {
		return nil
	}
	if err != nil {
		message := "Request body must be valid JSON."
		var typeErr *json.UnmarshalTypeError
		if errors.As(err, &typeErr) && typeErr.Field != "" {
			message = "Field \"" + typeErr.Field + "\" has the wrong type."
		}
		return &booking.Error{Status: http.StatusBadRequest, Code: booking.CodeValidation, Message: message}
	}
	return nil
}
