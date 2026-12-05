import { formatTime } from '@/lib/format'
import { createId } from '@/lib/id'
import { MockApiError, validationError } from '@/mock-server/errors'
import { RULES } from '@/mock-server/rules'
import { findTheatre, toShowWithTheatre } from '@/mock-server/services/mappers'
import { getDb, type ShowRecord } from '@/mock-server/store'
import type { CreateShowRequest, ShowWithTheatre } from '@/types/show'

const MIN_DURATION = 30
const MAX_DURATION = 300

/** All shows that have not ended, optionally for one theatre. */
export function listAdminShows(theatreId: string | null, now: Date): ShowWithTheatre[] {
    const db = getDb()
    return db.shows
        .filter(
            (show) =>
                (!theatreId || show.theatreId === theatreId) &&
                new Date(show.endsAt) > now
        )
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        .map((show) => toShowWithTheatre(db, show, now))
}

function validateShow(body: Partial<CreateShowRequest>, now: Date) {
    const fields: Record<string, string> = {}
    const movieTitle = body.movieTitle?.trim() ?? ''
    const startsAt = body.startsAt ? new Date(body.startsAt) : null
    const duration = Number(body.durationMinutes)

    if (!body.theatreId) fields.theatreId = 'Choose a theatre.'
    if (movieTitle.length < 1) fields.movieTitle = 'Enter the movie name.'
    else if (movieTitle.length > 100) fields.movieTitle = 'Movie name is too long.'
    if (!body.language?.trim()) fields.language = 'Enter the language.'
    if (!body.certificate?.trim()) fields.certificate = 'Choose a certificate.'
    if (
        !Number.isInteger(duration) ||
        duration < MIN_DURATION ||
        duration > MAX_DURATION
    ) {
        fields.durationMinutes = `Duration must be ${MIN_DURATION} to ${MAX_DURATION} minutes.`
    }
    if (body.projection !== '2D' && body.projection !== '3D') {
        fields.projection = 'Choose 2D or 3D.'
    }
    if (!startsAt || Number.isNaN(startsAt.getTime())) {
        fields.startsAt = 'Choose a date and start time.'
    } else if (startsAt <= now) {
        fields.startsAt = 'The show must start in the future.'
    }

    if (Object.keys(fields).length > 0) {
        throw validationError('Please fix the highlighted fields.', fields)
    }
    return { movieTitle, startsAt: startsAt!, duration }
}

/**
 * Creates a show. A theatre has one screen, so a new show may not overlap another
 * show on that screen, including the cleaning gap between shows.
 */
export function createShow(body: Partial<CreateShowRequest>, now: Date): ShowWithTheatre {
    const db = getDb()
    const { movieTitle, startsAt, duration } = validateShow(body, now)
    const theatre = findTheatre(db, body.theatreId!)

    const endsAt = new Date(startsAt.getTime() + duration * 60_000)
    const buffer = RULES.cleaningBufferMinutes * 60_000

    const clash = db.shows.find(
        (show) =>
            show.theatreId === theatre.id &&
            startsAt.getTime() < new Date(show.endsAt).getTime() + buffer &&
            endsAt.getTime() + buffer > new Date(show.startsAt).getTime()
    )
    if (clash) {
        throw new MockApiError(
            409,
            'SHOW_OVERLAP',
            `This clashes with "${clash.movie.title}" at ${formatTime(clash.startsAt)}. Shows need a ${RULES.cleaningBufferMinutes} minute gap on the same screen.`,
            { fields: { startsAt: 'Overlaps with another show on this screen.' } }
        )
    }

    const show: ShowRecord = {
        id: createId(),
        theatreId: theatre.id,
        movie: {
            title: movieTitle,
            language: body.language!.trim(),
            certificate: body.certificate!.trim(),
            durationMinutes: duration,
        },
        projection: body.projection!,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        glassesFee: body.projection === '3D' ? RULES.glassesFeePerSeat : 0,
    }
    db.shows.push(show)

    return toShowWithTheatre(db, show, now)
}
