import {
    AVAILABILITY_LABELS,
    getShowAvailability,
    type ShowAvailability,
} from '@/features/shows/availability'
import { cn } from '@/lib/cn'
import { formatTime } from '@/lib/format'
import type { Show } from '@/types/show'
import { Link } from 'react-router'

const TONE_CLASSES: Record<ShowAvailability, string> = {
    available: 'border-success/40 text-success hover:bg-success-soft',
    'filling-fast': 'border-warning/50 text-warning hover:bg-warning-soft',
    'almost-full': 'border-danger/40 text-danger hover:bg-danger-soft',
    'sold-out': 'border-border text-content-subtle',
    started: 'border-border text-content-subtle',
}

interface ShowtimeChipProps {
    show: Show
    now: number
}

export function ShowtimeChip({ show, now }: ShowtimeChipProps) {
    const availability = getShowAvailability(show, now)
    const isBookable = availability !== 'started' && availability !== 'sold-out'
    const label = AVAILABILITY_LABELS[availability]

    const content = (
        <>
            <span className="text-sm font-semibold tabular-nums">
                {formatTime(show.startsAt)}
            </span>
            <span className="text-[10px] font-medium tracking-wide uppercase opacity-80">
                {label}
            </span>
        </>
    )

    const className = cn(
        'flex min-w-24 flex-col items-center rounded-xl border px-4 py-2 transition-colors',
        TONE_CLASSES[availability]
    )

    if (!isBookable) {
        return (
            <span
                aria-disabled
                title={
                    availability === 'started'
                        ? 'This show has already started'
                        : 'No seats left'
                }
                className={cn(
                    className,
                    'cursor-not-allowed line-through decoration-1 opacity-60'
                )}
            >
                {content}
            </span>
        )
    }

    return (
        <Link
            to={`/shows/${show.id}`}
            aria-label={`${formatTime(show.startsAt)}, ${label}, ${show.availableSeats} seats left`}
            className={className}
        >
            {content}
        </Link>
    )
}
