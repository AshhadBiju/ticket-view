package booking

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"

	"moviebooking/internal/database"
)

// ListAdminShows returns all shows that have not ended, optionally for one theatre.
func (s *Service) ListAdminShows(ctx context.Context, theatreID string) ([]ShowWithTheatre, error) {
	now := s.now()
	var shows []Show
	var err error
	if theatreID == "" {
		shows, err = loadShows(ctx, s.db, now, "sh.ends_at > $1")
	} else {
		shows, err = loadShows(ctx, s.db, now, "sh.ends_at > $1 AND sh.theatre_id = $2", theatreID)
	}
	if err != nil {
		return nil, err
	}
	return withTheatres(ctx, s.db, shows)
}

// CreateShow schedules a new show. A theatre has one screen, so the show may not overlap
// another show on it, including the cleaning gap between shows.
func (s *Service) CreateShow(ctx context.Context, req CreateShowRequest) (ShowWithTheatre, error) {
	now := s.now()
	show, err := validateShow(req, now)
	if err != nil {
		return ShowWithTheatre{}, err
	}

	var showID string
	err = database.WithTx(ctx, s.db, func(tx pgx.Tx) error {
		var exists bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM theatres WHERE id = $1)`, show.TheatreID).
			Scan(&exists); err != nil {
			return err
		}
		if !exists {
			return notFound("Theatre not found.")
		}

		// Look for a clash first, only to give a helpful message naming the other show.
		// The real guarantee is the shows_no_overlap constraint, which also catches two admins
		// creating clashing shows at the same instant.
		var clashTitle string
		var clashStart time.Time
		err := tx.QueryRow(ctx, `
			SELECT movie_title, starts_at FROM shows
			WHERE theatre_id = $1 AND tstzrange(starts_at, screen_free_at) && tstzrange($2, $3)
			ORDER BY starts_at LIMIT 1`,
			show.TheatreID, show.StartsAt, show.ScreenFreeAt).Scan(&clashTitle, &clashStart)
		if err == nil {
			return showOverlapError(fmt.Sprintf("This clashes with %q at %s.", clashTitle, formatIST(clashStart)))
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return err
		}

		if err := tx.QueryRow(ctx, `
			INSERT INTO shows (theatre_id, movie_title, language, certificate, duration_minutes,
			                   projection, glasses_fee, starts_at, ends_at, screen_free_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
			RETURNING id`,
			show.TheatreID, show.MovieTitle, show.Language, show.Certificate, show.DurationMinutes,
			show.Projection, show.GlassesFee, show.StartsAt, show.EndsAt, show.ScreenFreeAt,
		).Scan(&showID); err != nil {
			return err
		}

		// Every seat of the hall starts out available for this show.
		_, err = tx.Exec(ctx, `
			INSERT INTO show_seats (show_id, seat_id)
			SELECT $1, id FROM seats WHERE theatre_id = $2`, showID, show.TheatreID)
		return err
	})
	if code, _ := pgErrorCode(err); code == pgExclusionViolation {
		err = showOverlapError("Another show was just scheduled at this time.")
	}
	if err != nil {
		return ShowWithTheatre{}, err
	}
	return loadShowWithTheatre(ctx, s.db, now, showID)
}

// NewShow is a validated show, ready to insert.
type NewShow struct {
	TheatreID       string
	MovieTitle      string
	Language        string
	Certificate     string
	DurationMinutes int
	Projection      string
	GlassesFee      int
	StartsAt        time.Time
	EndsAt          time.Time
	ScreenFreeAt    time.Time // EndsAt plus the cleaning gap
}

func validateShow(req CreateShowRequest, now time.Time) (NewShow, error) {
	fields := map[string]string{}
	show := NewShow{
		TheatreID:       strings.TrimSpace(req.TheatreID),
		MovieTitle:      strings.Join(strings.Fields(req.MovieTitle), " "),
		Language:        strings.TrimSpace(req.Language),
		Certificate:     strings.TrimSpace(req.Certificate),
		DurationMinutes: req.DurationMinutes,
		Projection:      req.Projection,
	}

	if show.TheatreID == "" {
		fields["theatreId"] = "Choose a theatre."
	}
	switch n := utf8.RuneCountInString(show.MovieTitle); {
	case n == 0:
		fields["movieTitle"] = "Enter the movie name."
	case n > 100:
		fields["movieTitle"] = "Movie name must be 100 characters or less."
	}
	switch n := utf8.RuneCountInString(show.Language); {
	case n == 0:
		fields["language"] = "Enter the language."
	case n > 40:
		fields["language"] = "Language must be 40 characters or less."
	}
	if !slices.Contains(Certificates, show.Certificate) {
		fields["certificate"] = "Choose a certificate."
	}
	if show.DurationMinutes < MinShowDurationMinutes || show.DurationMinutes > MaxShowDurationMinutes {
		fields["durationMinutes"] = fmt.Sprintf("Duration must be %d to %d minutes.",
			MinShowDurationMinutes, MaxShowDurationMinutes)
	}
	switch show.Projection {
	case "2D":
	case "3D":
		show.GlassesFee = GlassesFeePerSeat
	default:
		fields["projection"] = "Choose 2D or 3D."
	}

	// Shows start on a whole minute.
	startsAt, err := time.Parse(time.RFC3339Nano, strings.TrimSpace(req.StartsAt))
	startsAt = startsAt.UTC().Truncate(time.Minute)
	switch {
	case err != nil:
		fields["startsAt"] = "Choose a date and start time."
	case !startsAt.After(now):
		fields["startsAt"] = "The show must start in the future."
	case startsAt.After(now.AddDate(1, 0, 0)):
		fields["startsAt"] = "Shows can be scheduled up to one year ahead."
	}

	if len(fields) > 0 {
		return NewShow{}, validationError("Please fix the highlighted fields.", fields)
	}

	show.StartsAt = startsAt
	show.EndsAt = show.StartsAt.Add(time.Duration(show.DurationMinutes) * time.Minute)
	show.ScreenFreeAt = show.EndsAt.Add(CleaningBuffer)
	return show, nil
}

func showOverlapError(detail string) *Error {
	err := newError(http.StatusConflict, CodeShowOverlap,
		fmt.Sprintf("%s Shows need a %d minute gap on the same screen.", detail, int(CleaningBuffer.Minutes())))
	err.Details = &ErrorDetails{Fields: map[string]string{"startsAt": "Overlaps with another show on this screen."}}
	return err
}

// All theatres are in India, so times in messages are shown in IST (UTC+5:30, no daylight saving).
var ist = time.FixedZone("IST", 5*60*60+30*60)

func formatIST(t time.Time) string {
	return t.In(ist).Format("Mon 2 Jan, 3:04 PM")
}
