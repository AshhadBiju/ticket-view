import { findTheatre, toShow, toTheatreSummary } from '@/mock-server/services/mappers'
import { getDb } from '@/mock-server/store'
import type { Show } from '@/types/show'
import type { TheatreSummary } from '@/types/theatre'

export function listTheatres(): TheatreSummary[] {
    return getDb().theatres.map(toTheatreSummary)
}

export function getTheatre(theatreId: string): TheatreSummary {
    return toTheatreSummary(findTheatre(getDb(), theatreId))
}

/**
 * Shows of a theatre that have not ended yet, earliest first.
 * Shows that already started are included so the UI can show them as "Started".
 */
export function listTheatreShows(theatreId: string, now: Date): Show[] {
    const db = getDb()
    findTheatre(db, theatreId)

    return db.shows
        .filter((show) => show.theatreId === theatreId && new Date(show.endsAt) > now)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .map((show) => toShow(db, show, now))
}
