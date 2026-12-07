package seed

import "strconv"

// Tier is a price category in a theatre.
type Tier struct {
	ID    string
	Name  string
	Price int
}

// RowGroup is a block of consecutive rows that share a tier and a width.
type RowGroup struct {
	Rows        string // row letters front to back, e.g. "ABCD"
	TierID      string
	SeatsPerRow int // narrower groups are centred
}

// LayoutSpec describes a hall in a few lines instead of hundreds of seats.
type LayoutSpec struct {
	Tiers       []Tier
	Groups      []RowGroup
	AislesAfter []int // aisles come after these seat positions, counted in the widest row
}

// SeedSeat is one seat produced by Build.
type SeedSeat struct {
	Label       string
	RowLabel    string
	RowPosition int
	Number      int
	Column      int
	TierID      string
}

// Build expands a LayoutSpec into seats and returns them with the grid width (columns,
// including aisle columns). Same algorithm as frontend/src/mock-server/seed/layout-builder.ts.
func (spec LayoutSpec) Build() (seats []SeedSeat, columns int) {
	widest := 0
	for _, g := range spec.Groups {
		widest = max(widest, g.SeatsPerRow)
	}
	columns = widest + len(spec.AislesAfter)

	// Grid column of a seat position (0-based, in the widest row), skipping aisle columns.
	columnOf := func(position int) int {
		column := position
		for _, after := range spec.AislesAfter {
			if position >= after {
				column++
			}
		}
		return column
	}

	rowPosition := 0
	for _, g := range spec.Groups {
		offset := (widest - g.SeatsPerRow) / 2
		for _, r := range g.Rows {
			row := string(r)
			for i := 0; i < g.SeatsPerRow; i++ {
				number := i + 1
				seats = append(seats, SeedSeat{
					Label:       row + strconv.Itoa(number),
					RowLabel:    row,
					RowPosition: rowPosition,
					Number:      number,
					Column:      columnOf(i + offset),
					TierID:      g.TierID,
				})
			}
			rowPosition++
		}
	}
	return seats, columns
}
