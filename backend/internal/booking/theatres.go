package booking

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/jackc/pgx/v5"
)

// ListTheatres returns every theatre, grouped by city.
func (s *Service) ListTheatres(ctx context.Context) ([]TheatreSummary, error) {
	return loadTheatreSummaries(ctx, s.db, nil)
}

// GetTheatre returns one theatre without its seat layout.
func (s *Service) GetTheatre(ctx context.Context, theatreID string) (TheatreSummary, error) {
	theatres, err := loadTheatreSummaries(ctx, s.db, []string{theatreID})
	if err != nil {
		return TheatreSummary{}, err
	}
	if len(theatres) == 0 {
		return TheatreSummary{}, notFound("Theatre not found.")
	}
	return theatres[0], nil
}

// loadTheatreSummaries loads the given theatres, or all of them when ids is nil.
func loadTheatreSummaries(ctx context.Context, q querier, ids []string) ([]TheatreSummary, error) {
	rows, err := q.Query(ctx, `
		SELECT t.id, t.name, t.city, t.address,
		       t.screen_name, t.screen_format, t.screen_width_m, t.screen_height_m,
		       t.screen_bottom_edge_m, t.screen_curve_depth_m,
		       (SELECT count(*) FROM seats s WHERE s.theatre_id = t.id)
		FROM theatres t
		WHERE $1::text[] IS NULL OR t.id = ANY($1)
		ORDER BY t.city, t.name`, ids)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (TheatreSummary, error) {
		var t TheatreSummary
		err := row.Scan(&t.ID, &t.Name, &t.City, &t.Address,
			&t.Screen.Name, &t.Screen.Format, &t.Screen.WidthM, &t.Screen.HeightM,
			&t.Screen.BottomEdgeM, &t.Screen.CurveDepthM, &t.TotalSeats)
		return t, err
	})
}

// loadTheatre loads one theatre with its hall geometry and full seat layout.
func loadTheatre(ctx context.Context, q querier, theatreID string) (Theatre, error) {
	summaries, err := loadTheatreSummaries(ctx, q, []string{theatreID})
	if err != nil {
		return Theatre{}, err
	}
	if len(summaries) == 0 {
		return Theatre{}, notFound("Theatre not found.")
	}
	theatre := Theatre{TheatreSummary: summaries[0]}

	var geometry []byte
	err = q.QueryRow(ctx, `SELECT hall_geometry, layout_columns FROM theatres WHERE id = $1`, theatreID).
		Scan(&geometry, &theatre.Layout.Columns)
	if errors.Is(err, pgx.ErrNoRows) {
		return Theatre{}, notFound("Theatre not found.")
	}
	if err != nil {
		return Theatre{}, err
	}
	theatre.Geometry = json.RawMessage(geometry)

	tierRows, err := q.Query(ctx,
		`SELECT id, name, price FROM seat_tiers WHERE theatre_id = $1 ORDER BY price, id`, theatreID)
	if err != nil {
		return Theatre{}, err
	}
	theatre.Layout.Tiers, err = pgx.CollectRows(tierRows, pgx.RowToStructByPos[SeatTier])
	if err != nil {
		return Theatre{}, err
	}

	seatRows, err := q.Query(ctx, `
		SELECT label, row_label, seat_number, grid_column, tier_id
		FROM seats
		WHERE theatre_id = $1
		ORDER BY row_position, seat_number`, theatreID)
	if err != nil {
		return Theatre{}, err
	}
	seats, err := pgx.CollectRows(seatRows, func(row pgx.CollectableRow) (Seat, error) {
		var seat Seat
		err := row.Scan(&seat.Label, &seat.Row, &seat.Number, &seat.Column, &seat.TierID)
		seat.ID = seat.Label // the API identifies a seat by its label, e.g. "H12"
		return seat, err
	})
	if err != nil {
		return Theatre{}, err
	}

	// Seats arrive ordered front to back, so a new row starts whenever the row label changes.
	theatre.Layout.Rows = []SeatRow{}
	for _, seat := range seats {
		last := len(theatre.Layout.Rows) - 1
		if last < 0 || theatre.Layout.Rows[last].Label != seat.Row {
			theatre.Layout.Rows = append(theatre.Layout.Rows, SeatRow{Label: seat.Row, TierID: seat.TierID})
			last++
		}
		theatre.Layout.Rows[last].Seats = append(theatre.Layout.Rows[last].Seats, seat)
	}
	return theatre, nil
}
