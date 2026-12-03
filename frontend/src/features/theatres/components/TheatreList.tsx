'use client'

import { FilmIcon } from '@/components/icons'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Skeleton } from '@/components/ui/Skeleton'
import { useTheatres } from '@/features/theatres/api'
import { TheatreCard } from '@/features/theatres/components/TheatreCard'
import { motion } from 'motion/react'
import { useState } from 'react'

const ALL_CITIES = 'All'

export function TheatreList() {
    const { data: theatres, isPending, error, refetch } = useTheatres()
    const [city, setCity] = useState(ALL_CITIES)

    if (isPending) return <TheatreListSkeleton />
    if (error) return <ErrorState error={error} onRetry={() => refetch()} />
    if (theatres.length === 0) {
        return (
            <EmptyState
                icon={<FilmIcon />}
                title="No theatres yet"
                description="Theatres will appear here once they are added."
            />
        )
    }

    const cities = [ALL_CITIES, ...new Set(theatres.map((theatre) => theatre.city))]
    const visible =
        city === ALL_CITIES
            ? theatres
            : theatres.filter((theatre) => theatre.city === city)

    return (
        <div className="flex flex-col gap-6">
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <SegmentedControl
                    label="Filter by city"
                    options={cities.map((name) => ({ value: name, label: name }))}
                    value={city}
                    onChange={setCity}
                />
            </div>

            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((theatre, index) => (
                    <motion.li
                        key={theatre.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04, duration: 0.3 }}
                    >
                        <TheatreCard theatre={theatre} />
                    </motion.li>
                ))}
            </ul>
        </div>
    )
}

export function TheatreListSkeleton() {
    return (
        <div className="flex flex-col gap-6">
            <Skeleton className="h-9 w-72 rounded-full" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className="h-52 rounded-2xl" />
                ))}
            </div>
        </div>
    )
}
