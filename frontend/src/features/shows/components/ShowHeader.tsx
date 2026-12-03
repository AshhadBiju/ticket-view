import { BackLink } from '@/components/layout/BackLink'
import { Badge } from '@/components/ui/Badge'
import { ScreenFormatBadge } from '@/features/screen/ScreenFormatBadge'
import { formatDuration, formatShowDateTime } from '@/lib/format'
import type { Show } from '@/types/show'
import type { TheatreSummary } from '@/types/theatre'

interface ShowHeaderProps {
    show: Show
    theatre: TheatreSummary
}

/** Movie, theatre and time at the top of the seat selection page. */
export function ShowHeader({ show, theatre }: ShowHeaderProps) {
    return (
        <header className="flex flex-col gap-3">
            <BackLink href={`/theatres/${theatre.id}`}>{theatre.name}</BackLink>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-content sm:text-3xl">
                    {show.movie.title}
                </h1>
                <Badge tone={show.projection === '3D' ? 'accent' : 'neutral'}>
                    {show.projection}
                </Badge>
                <ScreenFormatBadge format={theatre.screen.format} size="md" />
            </div>
            <p className="text-sm text-content-muted">
                {formatShowDateTime(show.startsAt)} · {theatre.name}, {theatre.city} ·{' '}
                {show.movie.certificate} · {show.movie.language} ·{' '}
                {formatDuration(show.movie.durationMinutes)}
            </p>
        </header>
    )
}
