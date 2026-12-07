package booking

import (
	"encoding/json"
	"time"
)

// Request and response shapes of the REST API. They match the TypeScript types in
// frontend/src/types exactly; the json tags are the field names the frontend reads.

// ─── Theatres ────────────────────────────────────────────────────────────────

type Screen struct {
	Name        string  `json:"name"`
	Format      string  `json:"format"`
	WidthM      float64 `json:"widthM"`
	HeightM     float64 `json:"heightM"`
	BottomEdgeM float64 `json:"bottomEdgeM"`
	CurveDepthM float64 `json:"curveDepthM"`
}

type TheatreSummary struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	City       string `json:"city"`
	Address    string `json:"address"`
	Screen     Screen `json:"screen"`
	TotalSeats int    `json:"totalSeats"`
}

// Theatre is the full theatre including its seat layout. Embedding TheatreSummary puts its
// fields at the top level of the JSON, like `interface Theatre extends TheatreSummary`.
type Theatre struct {
	TheatreSummary
	Geometry json.RawMessage `json:"geometry"`
	Layout   SeatLayout      `json:"layout"`
}

type SeatTier struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Price int    `json:"price"`
}

type Seat struct {
	ID     string `json:"id"`
	Label  string `json:"label"`
	Row    string `json:"row"`
	Number int    `json:"number"`
	Column int    `json:"column"`
	TierID string `json:"tierId"`
}

type SeatRow struct {
	Label  string `json:"label"`
	TierID string `json:"tierId"`
	Seats  []Seat `json:"seats"`
}

type SeatLayout struct {
	Columns int        `json:"columns"`
	Rows    []SeatRow  `json:"rows"`
	Tiers   []SeatTier `json:"tiers"`
}

// ─── Shows ───────────────────────────────────────────────────────────────────

type Movie struct {
	Title           string `json:"title"`
	Language        string `json:"language"`
	DurationMinutes int    `json:"durationMinutes"`
	Certificate     string `json:"certificate"`
}

type Show struct {
	ID             string    `json:"id"`
	TheatreID      string    `json:"theatreId"`
	Movie          Movie     `json:"movie"`
	Projection     string    `json:"projection"`
	StartsAt       time.Time `json:"startsAt"`
	EndsAt         time.Time `json:"endsAt"`
	GlassesFee     int       `json:"glassesFee"`
	TotalSeats     int       `json:"totalSeats"`
	AvailableSeats int       `json:"availableSeats"`
}

type ShowWithTheatre struct {
	Show
	Theatre TheatreSummary `json:"theatre"`
}

// Seat statuses in a seat map.
const (
	SeatAvailable = "AVAILABLE"
	SeatHeld      = "HELD"
	SeatBooked    = "BOOKED"
)

// ShowSeatMap is everything the seat selection page needs, in one response.
type ShowSeatMap struct {
	Show               Show              `json:"show"`
	Theatre            Theatre           `json:"theatre"`
	SeatStatus         map[string]string `json:"seatStatus"` // seat id -> AVAILABLE | HELD | BOOKED
	MaxSeatsPerBooking int               `json:"maxSeatsPerBooking"`
	// Lets the browser run countdowns on server time, even if the device clock is wrong.
	ServerTime time.Time `json:"serverTime"`
}

type CreateShowRequest struct {
	TheatreID       string `json:"theatreId"`
	MovieTitle      string `json:"movieTitle"`
	Language        string `json:"language"`
	Certificate     string `json:"certificate"`
	DurationMinutes int    `json:"durationMinutes"`
	Projection      string `json:"projection"`
	StartsAt        string `json:"startsAt"` // ISO 8601
}

// ─── Holds and bookings ──────────────────────────────────────────────────────

type BookedSeat struct {
	ID       string `json:"id"`
	Label    string `json:"label"`
	TierName string `json:"tierName"`
	Price    int    `json:"price"`
}

type PriceBreakdown struct {
	Tickets    int `json:"tickets"`
	GlassesFee int `json:"glassesFee"`
	Total      int `json:"total"`
}

type Hold struct {
	ID         string          `json:"id"`
	Show       ShowWithTheatre `json:"show"`
	Seats      []BookedSeat    `json:"seats"`
	Price      PriceBreakdown  `json:"price"`
	ExpiresAt  time.Time       `json:"expiresAt"`
	ServerTime time.Time       `json:"serverTime"`
}

type CreateHoldRequest struct {
	SeatIDs []string `json:"seatIds"`
}

// Booking statuses.
const (
	StatusConfirmed = "CONFIRMED"
	StatusCancelled = "CANCELLED"
)

type CancellationPolicy struct {
	Allowed       bool      `json:"allowed"`
	Reason        string    `json:"reason,omitempty"`
	CutoffAt      time.Time `json:"cutoffAt"`
	ProcessingFee int       `json:"processingFee"`
	RefundAmount  int       `json:"refundAmount"`
}

type Refund struct {
	Amount        int `json:"amount"`
	ProcessingFee int `json:"processingFee"`
}

type Booking struct {
	ID           string             `json:"id"`
	Reference    string             `json:"reference"`
	Status       string             `json:"status"`
	Show         ShowWithTheatre    `json:"show"`
	Seats        []BookedSeat       `json:"seats"`
	CustomerName string             `json:"customerName"`
	Phone        string             `json:"phone"`
	Price        PriceBreakdown     `json:"price"`
	CreatedAt    time.Time          `json:"createdAt"`
	CancelledAt  *time.Time         `json:"cancelledAt,omitempty"`
	Refund       *Refund            `json:"refund,omitempty"`
	Cancellation CancellationPolicy `json:"cancellation"`
}

type CreateBookingRequest struct {
	HoldID       string `json:"holdId"`
	CustomerName string `json:"customerName"`
	Phone        string `json:"phone"`
}

type CancelBookingRequest struct {
	Phone string `json:"phone"` // must match the booking; stands in for real authentication
}
