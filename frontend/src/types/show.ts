import type { Theatre, TheatreSummary } from '@/types/theatre'

export type Projection = '2D' | '3D'

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'BOOKED'

export interface Movie {
    title: string
    language: string
    durationMinutes: number
    /** Censor certificate, e.g. "U", "UA", "A". */
    certificate: string
}

export interface Show {
    id: string
    theatreId: string
    movie: Movie
    projection: Projection
    /** ISO 8601 timestamp. */
    startsAt: string
    endsAt: string
    /** Per seat, charged only for 3D shows. 0 for 2D. */
    glassesFee: number
    totalSeats: number
    availableSeats: number
}

export interface ShowWithTheatre extends Show {
    theatre: TheatreSummary
}

/** Everything the seat selection page needs in one response. */
export interface ShowSeatMap {
    show: Show
    theatre: Theatre
    /** Status for every seat id in the layout. */
    seatStatus: Record<string, SeatStatus>
    /** Max seats one booking may contain. */
    maxSeatsPerBooking: number
    /** Server time, so client countdowns are not skewed by a wrong device clock. */
    serverTime: string
}

export interface CreateShowRequest {
    theatreId: string
    movieTitle: string
    language: string
    certificate: string
    durationMinutes: number
    projection: Projection
    /** ISO 8601 timestamp. */
    startsAt: string
}
