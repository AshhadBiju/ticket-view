'use client'

import { CalendarIcon } from '@/components/icons'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { useAdminShows } from '@/features/admin/api'
import { DateStrip } from '@/features/shows/components/DateStrip'
import { getShowDates } from '@/features/shows/group-shows'
import { formatDay, formatTime, toDateKey } from '@/lib/format'
import type { ShowWithTheatre } from '@/types/show'
import Link from 'next/link'
import { useState } from 'react'

interface AdminShowListProps {
    theatreId: string
    now: number
    /** Id of a show just created, briefly highlighted. */
    highlightId: string | null
}

export function AdminShowList({ theatreId, now, highlightId }: AdminShowListProps) {
    const showsQuery = useAdminShows(theatreId)
    const [pickedDate, setPickedDate] = useState<string | null>(null)

    if (showsQuery.isPending) {
        return (
            <div className="flex flex-col gap-2">
                {Array.from({ length: 5 }, (_, index) => (
                    <Skeleton key={index} className="h-16 rounded-xl" />
                ))}
            </div>
        )
    }
    if (showsQuery.error) {
        return (
            <ErrorState error={showsQuery.error} onRetry={() => showsQuery.refetch()} />
        )
    }
    if (showsQuery.data.length === 0) {
        return (
            <EmptyState
                icon={<CalendarIcon />}
                title="No upcoming shows"
                description="Create one with the form."
            />
        )
    }

    const shows = showsQuery.data
    const dates = getShowDates(shows)
    // Jump to the day of a newly created show, otherwise the picked or first day.
    const highlighted = shows.find((show) => show.id === highlightId)
    const selectedDate =
        (pickedDate && dates.includes(pickedDate) ? pickedDate : null) ??
        (highlighted ? toDateKey(highlighted.startsAt) : dates[0])
    const visibleShows = shows.filter((show) => toDateKey(show.startsAt) === selectedDate)

    return (
        <div className="flex flex-col gap-4">
            <DateStrip
                dateKeys={dates}
                selected={selectedDate}
                todayKey={toDateKey(new Date(now))}
                onSelect={setPickedDate}
            />
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                {visibleShows.map((show) => (
                    <AdminShowRow
                        key={show.id}
                        show={show}
                        now={now}
                        isHighlighted={show.id === highlightId}
                    />
                ))}
            </ul>
        </div>
    )
}

function AdminShowRow({
    show,
    now,
    isHighlighted,
}: {
    show: ShowWithTheatre
    now: number
    isHighlighted: boolean
}) {
    const booked = show.totalSeats - show.availableSeats
    const occupancy = Math.round((booked / show.totalSeats) * 100)
    const hasStarted = new Date(show.startsAt).getTime() <= now

    return (
        <li className={isHighlighted ? 'bg-success-soft' : undefined}>
            <Link
                href={`/shows/${show.id}`}
                className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-muted"
            >
                <div className="w-20 shrink-0">
                    <p className="text-sm font-semibold text-content tabular-nums">
                        {formatTime(show.startsAt)}
                    </p>
                    <p className="text-xs text-content-subtle">
                        {formatDay(show.startsAt)}
                    </p>
                </div>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-content">
                        {show.movie.title}
                    </p>
                    <p className="text-xs text-content-muted">
                        {show.movie.language} · {show.projection}
                    </p>
                </div>
                <div className="hidden w-32 shrink-0 sm:block">
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                        <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${occupancy}%` }}
                        />
                    </div>
                    <p className="mt-1 text-xs text-content-subtle tabular-nums">
                        {booked}/{show.totalSeats} booked
                    </p>
                </div>
                {hasStarted ? (
                    <Badge>Started</Badge>
                ) : (
                    <Badge tone="success">Upcoming</Badge>
                )}
            </Link>
        </li>
    )
}
