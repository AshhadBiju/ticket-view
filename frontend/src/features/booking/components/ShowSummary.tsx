import { CalendarIcon, MapPinIcon } from '@/components/icons'
import { Badge } from '@/components/ui/Badge'
import { ScreenFormatBadge } from '@/features/screen/ScreenFormatBadge'
import { formatDuration, formatShowDateTime } from '@/lib/format'
import type { BookedSeat } from '@/types/booking'
import type { ShowWithTheatre } from '@/types/show'

interface ShowSummaryProps {
    show: ShowWithTheatre
    seats: BookedSeat[]
}

/** Movie, theatre, time and seat chips. Used on checkout and the ticket page. */
export function ShowSummary({ show, seats }: ShowSummaryProps) {
    return (
        <div className="flex flex-col gap-4">
            <div>
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-tight text-content">
                        {show.movie.title}
                    </h2>
                    <Badge tone={show.projection === '3D' ? 'accent' : 'neutral'}>
                        {show.projection}
                    </Badge>
                    <ScreenFormatBadge format={show.theatre.screen.format} />
                </div>
                <p className="mt-1 text-sm text-content-muted">
                    {show.movie.certificate} · {show.movie.language} ·{' '}
                    {formatDuration(show.movie.durationMinutes)}
                </p>
            </div>

            <ul className="flex flex-col gap-1.5 text-sm text-content-muted">
                <li className="flex items-center gap-2">
                    <CalendarIcon size={16} className="shrink-0" />
                    <span className="text-content">
                        {formatShowDateTime(show.startsAt)}
                    </span>
                </li>
                <li className="flex items-center gap-2">
                    <MapPinIcon size={16} className="shrink-0" />
                    {show.theatre.name}, {show.theatre.city} · {show.theatre.screen.name}
                </li>
            </ul>

            <div className="flex flex-wrap gap-1.5">
                {seats.map((seat) => (
                    <span
                        key={seat.id}
                        className="rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-sm font-semibold text-content tabular-nums"
                    >
                        {seat.label}
                    </span>
                ))}
            </div>
        </div>
    )
}
