/**
 * Every screen format we support. Each one is described (label, look, 3D traits)
 * in `features/seat-view/screen-formats.ts`.
 */
export type ScreenFormat =
    'FLAT' | 'SCOPE' | 'IMAX' | 'EPIQ' | 'DOLBY_CINEMA' | 'SCREENX' | 'LED' | 'FOUR_DX'

/**
 * The single screen (hall) of a theatre, measured in metres.
 * These real measurements drive the 3D seat view and the viewing-angle score.
 */
export interface Screen {
    name: string
    format: ScreenFormat
    widthM: number
    heightM: number
    /** Height of the bottom edge of the screen above the front floor. */
    bottomEdgeM: number
    /** How far the middle of a curved screen sits back from its edges. 0 = flat. */
    curveDepthM: number
}

/** Physical layout of the seating area, in metres. */
export interface HallGeometry {
    /** Distance from the screen to the eyes of a viewer in the first row. */
    firstRowDistanceM: number
    /** Distance between the same point of two consecutive rows. */
    rowSpacingM: number
    /** Width of one seat including its armrest. */
    seatWidthM: number
    /** How much higher each row is than the row in front (stadium seating). */
    rowRiseM: number
    /** Width of an aisle gap in the layout. */
    aisleWidthM: number
    ceilingHeightM: number
}

export interface SeatTier {
    id: string
    name: string
    /** Ticket price in rupees. Display only, no real payment happens. */
    price: number
}

export interface Seat {
    id: string
    /** Human label shown to users, e.g. "H12". */
    label: string
    row: string
    number: number
    /** Zero-based column in the layout grid. Missing columns are aisles. */
    column: number
    tierId: string
}

export interface SeatRow {
    label: string
    tierId: string
    seats: Seat[]
}

export interface SeatLayout {
    /** Total columns in the grid, including aisle columns. */
    columns: number
    /** Ordered from the screen (front) to the back. */
    rows: SeatRow[]
    tiers: SeatTier[]
}

export interface TheatreSummary {
    id: string
    name: string
    city: string
    address: string
    screen: Screen
    totalSeats: number
}

export interface Theatre extends TheatreSummary {
    geometry: HallGeometry
    layout: SeatLayout
}
