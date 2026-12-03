import { toDateKey } from '@/lib/format'
import type { Show } from '@/types/show'

/** Unique dates (theatre time) that have at least one show, in order. */
export function getShowDates(shows: Show[]): string[] {
    return [...new Set(shows.map((show) => toDateKey(show.startsAt)))].sort()
}

/**
 * Groups one day's shows by movie version (title + language + 2D/3D),
 * keeping the order of the earliest show of each group.
 */
export function groupShowsByMovie(shows: Show[], dateKey: string): Show[][] {
    const groups = new Map<string, Show[]>()

    shows
        .filter((show) => toDateKey(show.startsAt) === dateKey)
        .forEach((show) => {
            const key = `${show.movie.title}|${show.movie.language}|${show.projection}`
            groups.set(key, [...(groups.get(key) ?? []), show])
        })

    return [...groups.values()]
}
