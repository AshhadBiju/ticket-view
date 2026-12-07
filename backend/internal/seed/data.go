package seed

// Seed data: fictional theatres (one per screen format) and films. Kept identical to
// frontend/src/mock-server/seed so the app looks the same with or without the backend.

type Screen struct {
	Name        string
	Format      string
	WidthM      float64
	HeightM     float64
	BottomEdgeM float64
	CurveDepthM float64
}

// Geometry is stored as JSON and sent to the frontend as is, so the json tags are the API names.
type Geometry struct {
	FirstRowDistanceM float64 `json:"firstRowDistanceM"`
	RowSpacingM       float64 `json:"rowSpacingM"`
	SeatWidthM        float64 `json:"seatWidthM"`
	RowRiseM          float64 `json:"rowRiseM"`
	AisleWidthM       float64 `json:"aisleWidthM"`
	CeilingHeightM    float64 `json:"ceilingHeightM"`
}

type Theatre struct {
	ID       string
	Name     string
	City     string
	Address  string
	Screen   Screen
	Geometry Geometry
	Layout   LayoutSpec
}

type Movie struct {
	Title           string
	Language        string
	DurationMinutes int
	Certificate     string
	Is3D            bool
}

// Start times used for every theatre each day, in IST. Spaced for the longest film plus the
// cleaning gap.
var DailyStartTimes = []string{"10:00", "13:30", "17:00", "20:30"}

// How many days of shows to keep scheduled, starting today.
const SeedDays = 7

var Movies = []Movie{
	{Title: "Starfall", Language: "English", DurationMinutes: 148, Certificate: "UA", Is3D: true},
	{Title: "The Last Monsoon", Language: "Malayalam", DurationMinutes: 132, Certificate: "U"},
	{Title: "Neon Tides", Language: "Hindi", DurationMinutes: 155, Certificate: "UA"},
	{Title: "Echoes of Kaveri", Language: "Tamil", DurationMinutes: 140, Certificate: "U"},
	{Title: "Iron Orchard", Language: "English", DurationMinutes: 125, Certificate: "A"},
	{Title: "Paper Planets", Language: "English", DurationMinutes: 105, Certificate: "U", Is3D: true},
}

var Theatres = []Theatre{
	{
		ID: "starlight-imax-kochi", Name: "Starlight IMAX", City: "Kochi", Address: "Marine Drive, Ernakulam",
		Screen:   Screen{Name: "IMAX Hall", Format: "IMAX", WidthM: 22, HeightM: 15.4, BottomEdgeM: 0.8, CurveDepthM: 1.2},
		Geometry: Geometry{FirstRowDistanceM: 6, RowSpacingM: 1.1, SeatWidthM: 0.6, RowRiseM: 0.45, AisleWidthM: 1.2, CeilingHeightM: 18},
		Layout: LayoutSpec{
			Tiers: []Tier{{"classic", "Classic", 300}, {"prime", "Prime", 450}, {"recliner", "Recliner", 750}},
			Groups: []RowGroup{
				{Rows: "ABCD", TierID: "classic", SeatsPerRow: 24},
				{Rows: "EFGHIJK", TierID: "prime", SeatsPerRow: 24},
				{Rows: "LM", TierID: "recliner", SeatsPerRow: 16},
			},
			AislesAfter: []int{6, 18},
		},
	},
	{
		ID: "aurora-epiq-kochi", Name: "Aurora EPIQ", City: "Kochi", Address: "Lulu Mall, Edappally",
		Screen:   Screen{Name: "EPIQ 1", Format: "EPIQ", WidthM: 18, HeightM: 7.6, BottomEdgeM: 1.4, CurveDepthM: 0.6},
		Geometry: Geometry{FirstRowDistanceM: 5.5, RowSpacingM: 1.1, SeatWidthM: 0.58, RowRiseM: 0.35, AisleWidthM: 1.1, CeilingHeightM: 11},
		Layout: LayoutSpec{
			Tiers: []Tier{{"silver", "Silver", 250}, {"gold", "Gold", 380}, {"recliner", "Recliner", 650}},
			Groups: []RowGroup{
				{Rows: "ABC", TierID: "silver", SeatsPerRow: 20},
				{Rows: "DEFGHI", TierID: "gold", SeatsPerRow: 20},
				{Rows: "JK", TierID: "recliner", SeatsPerRow: 12},
			},
			AislesAfter: []int{4, 16},
		},
	},
	{
		ID: "grand-palladium-bengaluru", Name: "Grand Palladium", City: "Bengaluru", Address: "MG Road, Shanthala Nagar",
		Screen:   Screen{Name: "Audi 2", Format: "SCOPE", WidthM: 14, HeightM: 5.85, BottomEdgeM: 1.3, CurveDepthM: 0},
		Geometry: Geometry{FirstRowDistanceM: 4.5, RowSpacingM: 1.0, SeatWidthM: 0.55, RowRiseM: 0.3, AisleWidthM: 1.0, CeilingHeightM: 9},
		Layout: LayoutSpec{
			Tiers: []Tier{{"silver", "Silver", 200}, {"gold", "Gold", 300}},
			Groups: []RowGroup{
				{Rows: "ABCD", TierID: "silver", SeatsPerRow: 18},
				{Rows: "EFGHIJ", TierID: "gold", SeatsPerRow: 18},
			},
			AislesAfter: []int{9},
		},
	},
	{
		ID: "prism-screenx-bengaluru", Name: "Prism ScreenX", City: "Bengaluru", Address: "Whitefield Main Road",
		Screen:   Screen{Name: "ScreenX", Format: "SCREENX", WidthM: 13, HeightM: 5.45, BottomEdgeM: 1.3, CurveDepthM: 0},
		Geometry: Geometry{FirstRowDistanceM: 4.5, RowSpacingM: 1.0, SeatWidthM: 0.56, RowRiseM: 0.3, AisleWidthM: 1.0, CeilingHeightM: 8.5},
		Layout: LayoutSpec{
			Tiers: []Tier{{"standard", "Standard", 320}, {"premium", "Premium", 420}},
			Groups: []RowGroup{
				{Rows: "ABCDE", TierID: "standard", SeatsPerRow: 16},
				{Rows: "FGHIJ", TierID: "premium", SeatsPerRow: 16},
			},
			AislesAfter: []int{3, 13},
		},
	},
	{
		ID: "onyx-led-mumbai", Name: "Onyx LED Studio", City: "Mumbai", Address: "Lower Parel, Phoenix Mills",
		Screen:   Screen{Name: "LED Studio", Format: "LED", WidthM: 10.3, HeightM: 5.4, BottomEdgeM: 1.2, CurveDepthM: 0},
		Geometry: Geometry{FirstRowDistanceM: 4, RowSpacingM: 1.15, SeatWidthM: 0.6, RowRiseM: 0.3, AisleWidthM: 1.0, CeilingHeightM: 8},
		Layout: LayoutSpec{
			Tiers: []Tier{{"premium", "Premium", 450}, {"recliner", "Recliner", 700}},
			Groups: []RowGroup{
				{Rows: "ABCDEF", TierID: "premium", SeatsPerRow: 14},
				{Rows: "GH", TierID: "recliner", SeatsPerRow: 10},
			},
			AislesAfter: []int{7},
		},
	},
	{
		ID: "velvet-dolby-mumbai", Name: "Velvet Dolby Cinema", City: "Mumbai", Address: "Bandra Kurla Complex",
		Screen:   Screen{Name: "Dolby Cinema", Format: "DOLBY_CINEMA", WidthM: 15, HeightM: 6.3, BottomEdgeM: 1.3, CurveDepthM: 0.3},
		Geometry: Geometry{FirstRowDistanceM: 5, RowSpacingM: 1.4, SeatWidthM: 0.75, RowRiseM: 0.4, AisleWidthM: 1.2, CeilingHeightM: 9.5},
		Layout: LayoutSpec{
			Tiers:       []Tier{{"recliner", "Recliner", 600}},
			Groups:      []RowGroup{{Rows: "ABCDEFGHI", TierID: "recliner", SeatsPerRow: 14}},
			AislesAfter: []int{2, 12},
		},
	},
	{
		ID: "motion-4dx-chennai", Name: "Motion 4DX", City: "Chennai", Address: "Anna Salai, Teynampet",
		Screen:   Screen{Name: "4DX", Format: "FOUR_DX", WidthM: 11, HeightM: 4.6, BottomEdgeM: 1.4, CurveDepthM: 0},
		Geometry: Geometry{FirstRowDistanceM: 4.5, RowSpacingM: 1.2, SeatWidthM: 0.62, RowRiseM: 0.35, AisleWidthM: 1.1, CeilingHeightM: 8},
		Layout: LayoutSpec{
			Tiers:       []Tier{{"motion", "4DX Motion", 550}},
			Groups:      []RowGroup{{Rows: "ABCDEFG", TierID: "motion", SeatsPerRow: 12}},
			AislesAfter: []int{4, 8},
		},
	},
	{
		ID: "heritage-talkies-chennai", Name: "Heritage Talkies", City: "Chennai", Address: "T. Nagar, Pondy Bazaar",
		Screen:   Screen{Name: "Main Screen", Format: "FLAT", WidthM: 9, HeightM: 4.85, BottomEdgeM: 1.2, CurveDepthM: 0},
		Geometry: Geometry{FirstRowDistanceM: 3.5, RowSpacingM: 0.95, SeatWidthM: 0.52, RowRiseM: 0.18, AisleWidthM: 0.9, CeilingHeightM: 7},
		Layout: LayoutSpec{
			Tiers: []Tier{{"first-class", "First Class", 150}, {"balcony", "Balcony", 200}},
			Groups: []RowGroup{
				{Rows: "ABCDEFG", TierID: "first-class", SeatsPerRow: 10},
				{Rows: "HIJ", TierID: "balcony", SeatsPerRow: 10},
			},
			AislesAfter: []int{5},
		},
	},
}
