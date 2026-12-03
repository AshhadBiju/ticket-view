import { GlassesIcon } from '@/components/icons'
import { Badge } from '@/components/ui/Badge'
import { ShowtimeChip } from '@/features/shows/components/ShowtimeChip'
import { formatCurrency, formatDuration } from '@/lib/format'
import type { Show } from '@/types/show'

interface MovieShowtimesProps {
    /** Shows of one movie (same title, language and 2D/3D) on one day. */
    shows: Show[]
    now: number
}

/** One movie row: title, details and its show time chips. */
export function MovieShowtimes({ shows, now }: MovieShowtimesProps) {
    const [first] = shows
    const { movie, projection, glassesFee } = first

    return (
        <article className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="text-lg font-semibold tracking-tight text-content">
                        {movie.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-content-muted">
                        {movie.certificate} · {movie.language} ·{' '}
                        {formatDuration(movie.durationMinutes)}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge tone={projection === '3D' ? 'accent' : 'neutral'}>
                        {projection}
                    </Badge>
                    {projection === '3D' && (
                        <Badge tone="neutral" title="3D glasses are charged separately">
                            <GlassesIcon size={13} />+{formatCurrency(glassesFee)} glasses
                        </Badge>
                    )}
                </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
                {shows.map((show) => (
                    <ShowtimeChip key={show.id} show={show} now={now} />
                ))}
            </div>
        </article>
    )
}
