'use client'

import { CalendarIcon, MapPinIcon } from '@/components/icons'
import { BackLink } from '@/components/layout/BackLink'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { ScreenSpecs } from '@/features/screen/ScreenSpecs'
import { DateStrip } from '@/features/shows/components/DateStrip'
import { MovieShowtimes } from '@/features/shows/components/MovieShowtimes'
import { getShowDates, groupShowsByMovie } from '@/features/shows/group-shows'
import { useTheatre, useTheatreShows } from '@/features/theatres/api'
import { useNow } from '@/hooks/useNow'
import { toDateKey } from '@/lib/format'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'

export function TheatreShowsView({ theatreId }: { theatreId: string }) {
    const theatreQuery = useTheatre(theatreId)
    const showsQuery = useTheatreShows(theatreId)
    const now = useNow()
    const [pickedDate, setPickedDate] = useState<string | null>(null)

    if (theatreQuery.isPending || showsQuery.isPending) return <TheatreShowsSkeleton />

    const error = theatreQuery.error ?? showsQuery.error
    if (error) {
        return (
            <>
                <BackLink href="/">All theatres</BackLink>
                <ErrorState
                    error={error}
                    title="Could not load this theatre"
                    onRetry={() => {
                        theatreQuery.refetch()
                        showsQuery.refetch()
                    }}
                />
            </>
        )
    }

    const theatre = theatreQuery.data!
    const shows = showsQuery.data!
    const dates = getShowDates(shows)
    // Fall back to the first date if nothing is picked or the picked date has no shows left.
    const selectedDate = pickedDate && dates.includes(pickedDate) ? pickedDate : dates[0]
    const movieGroups = selectedDate ? groupShowsByMovie(shows, selectedDate) : []

    return (
        <div className="flex flex-col gap-8">
            <PageHeader
                eyebrow={<BackLink href="/">All theatres</BackLink>}
                title={theatre.name}
                description={
                    <span className="flex items-center gap-1.5">
                        <MapPinIcon size={16} className="shrink-0" />
                        {theatre.address}, {theatre.city}
                    </span>
                }
            />

            <ScreenSpecs screen={theatre.screen} />

            {dates.length === 0 ? (
                <EmptyState
                    icon={<CalendarIcon />}
                    title="No upcoming shows"
                    description="This theatre has no shows scheduled yet. Check back later or pick another theatre."
                />
            ) : (
                <section aria-label="Shows" className="flex flex-col gap-5">
                    <DateStrip
                        dateKeys={dates}
                        selected={selectedDate}
                        todayKey={toDateKey(new Date(now))}
                        onSelect={setPickedDate}
                    />

                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={selectedDate}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.18 }}
                            className="flex flex-col gap-3"
                        >
                            {movieGroups.map((group) => (
                                <MovieShowtimes
                                    key={group[0].id}
                                    shows={group}
                                    now={now}
                                />
                            ))}
                        </motion.div>
                    </AnimatePresence>
                </section>
            )}
        </div>
    )
}

export function TheatreShowsSkeleton() {
    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-9 w-64" />
                <Skeleton className="h-5 w-80" />
            </div>
            <Skeleton className="h-40 rounded-2xl" />
            <div className="flex gap-2">
                {Array.from({ length: 7 }, (_, index) => (
                    <Skeleton key={index} className="h-20 w-16 rounded-2xl" />
                ))}
            </div>
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
        </div>
    )
}
