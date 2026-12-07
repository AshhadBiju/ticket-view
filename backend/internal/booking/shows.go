package booking

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5"
)

// ListTheatreShows returns a theatre's shows that have not ended yet, earliest first.
// Shows that already started are included so the UI can label them "Started".
func (s *Service) ListTheatreShows(ctx context.Context, theatreID string) ([]Show, error) {
	if _, err := s.GetTheatre(ctx, theatreID); err != nil {
		return nil, err
	}
	return loadShows(ctx, s.db, s.now(), "sh.theatre_id = $2 AND sh.ends_at > $1", theatreID)
}

// GetSeatMap returns the show, its theatre layout and the live status of every seat.
func (s *Service) GetSeatMap(ctx context.Context, showID string) (ShowSeatMap, error) {
	now := s.now()
	show, err := loadShow(ctx, s.db, now, showID)
	if err != nil {
		return ShowSeatMap{}, err
	}
	theatre, err := loadTheatre(ctx, s.db, show.TheatreID)
	if err != nil {
		return ShowSeatMap{}, err
	}

	rows, err := s.db.Query(ctx, `
		SELECT s.label,
		       CASE WHEN ss.booking_id IS NOT NULL THEN 'BOOKED'
		            WHEN ss.held_until > $2 THEN 'HELD'
		            ELSE 'AVAILABLE' END
		FROM show_seats ss
		JOIN seats s ON s.id = ss.seat_id
		WHERE ss.show_id = $1`, showID, now)
	if err != nil {
		return ShowSeatMap{}, err
	}
	statuses := make(map[string]string, show.TotalSeats)
	var label, status string
	if _, err := pgx.ForEachRow(rows, []any{&label, &status}, func() error {
		statuses[label] = status
		return nil
	}); err != nil {
		return ShowSeatMap{}, err
	}

	return ShowSeatMap{
		Show:               show,
		Theatre:            theatre,
		SeatStatus:         statuses,
		MaxSeatsPerBooking: MaxSeatsPerBooking,
		ServerTime:         now,
	}, nil
}

// showSelect reads shows together with their seat counts. $1 must always be "now", because a
// seat whose hold has expired counts as available.
const showSelect = `
	SELECT sh.id, sh.theatre_id, sh.movie_title, sh.language, sh.duration_minutes, sh.certificate,
	       sh.projection, sh.starts_at, sh.ends_at, sh.glasses_fee,
	       counts.total, counts.available
	FROM shows sh
	CROSS JOIN LATERAL (
		SELECT count(*) AS total,
		       count(*) FILTER (WHERE ss.booking_id IS NULL
		                          AND (ss.held_until IS NULL OR ss.held_until <= $1)) AS available
		FROM show_seats ss
		WHERE ss.show_id = sh.id
	) counts`

// loadShows returns the shows matching condition, earliest first. condition is a SQL
// expression written in this package (never user input); $1 is now and $2... are args.
func loadShows(ctx context.Context, q querier, now time.Time, condition string, args ...any) ([]Show, error) {
	rows, err := q.Query(ctx, showSelect+" WHERE "+condition+" ORDER BY sh.starts_at, sh.id",
		append([]any{now}, args...)...)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (Show, error) {
		var sh Show
		err := row.Scan(&sh.ID, &sh.TheatreID, &sh.Movie.Title, &sh.Movie.Language,
			&sh.Movie.DurationMinutes, &sh.Movie.Certificate, &sh.Projection,
			&sh.StartsAt, &sh.EndsAt, &sh.GlassesFee, &sh.TotalSeats, &sh.AvailableSeats)
		sh.StartsAt, sh.EndsAt = utc(sh.StartsAt), utc(sh.EndsAt)
		return sh, err
	})
}

func loadShow(ctx context.Context, q querier, now time.Time, showID string) (Show, error) {
	if !isUUID(showID) {
		return Show{}, notFound("This show does not exist or was removed.")
	}
	shows, err := loadShows(ctx, q, now, "sh.id = $2", showID)
	if err != nil {
		return Show{}, err
	}
	if len(shows) == 0 {
		return Show{}, notFound("This show does not exist or was removed.")
	}
	return shows[0], nil
}

// withTheatres attaches the theatre summary to each show, loading each theatre only once.
func withTheatres(ctx context.Context, q querier, shows []Show) ([]ShowWithTheatre, error) {
	ids := []string{}
	seen := map[string]bool{}
	for _, sh := range shows {
		if !seen[sh.TheatreID] {
			seen[sh.TheatreID] = true
			ids = append(ids, sh.TheatreID)
		}
	}
	theatres, err := loadTheatreSummaries(ctx, q, ids)
	if err != nil {
		return nil, err
	}
	byID := make(map[string]TheatreSummary, len(theatres))
	for _, t := range theatres {
		byID[t.ID] = t
	}

	result := make([]ShowWithTheatre, len(shows))
	for i, sh := range shows {
		result[i] = ShowWithTheatre{Show: sh, Theatre: byID[sh.TheatreID]}
	}
	return result, nil
}

func loadShowWithTheatre(ctx context.Context, q querier, now time.Time, showID string) (ShowWithTheatre, error) {
	show, err := loadShow(ctx, q, now, showID)
	if err != nil {
		return ShowWithTheatre{}, err
	}
	shows, err := withTheatres(ctx, q, []Show{show})
	if err != nil {
		return ShowWithTheatre{}, err
	}
	return shows[0], nil
}

func showStartedError() *Error {
	return newError(422, CodeShowStarted, "This show has already started. Please pick another show time.")
}
