'use client'

import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/ErrorState'
import { SelectField } from '@/components/ui/form/SelectField'
import { Skeleton } from '@/components/ui/Skeleton'
import { AdminShowList } from '@/features/admin/components/AdminShowList'
import { CreateShowForm } from '@/features/admin/components/CreateShowForm'
import { useTheatres } from '@/features/theatres/api'
import { useNow } from '@/hooks/useNow'
import { toDateKey } from '@/lib/format'
import type { ShowWithTheatre } from '@/types/show'
import { useState } from 'react'

/** Open admin page (no login, as allowed by the brief): create shows, see bookings per show. */
export function AdminView() {
    const theatresQuery = useTheatres()
    const now = useNow()
    const [pickedTheatreId, setPickedTheatreId] = useState<string | null>(null)
    const [lastCreatedId, setLastCreatedId] = useState<string | null>(null)

    if (theatresQuery.isPending) return <AdminSkeleton />
    if (theatresQuery.error) {
        return (
            <ErrorState
                error={theatresQuery.error}
                onRetry={() => theatresQuery.refetch()}
            />
        )
    }

    const theatres = theatresQuery.data
    const listTheatreId = pickedTheatreId ?? theatres[0]?.id ?? ''

    const handleCreated = (show: ShowWithTheatre) => {
        setPickedTheatreId(show.theatreId)
        setLastCreatedId(show.id)
    }

    return (
        <div className="flex flex-col gap-8">
            <PageHeader
                title="Admin"
                description="Schedule shows. A theatre has one screen, so shows on it cannot overlap (15 minute cleaning gap)."
            />

            <div className="grid items-start gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
                <Card className="p-5 sm:p-6 lg:sticky lg:top-20">
                    <h2 className="mb-4 text-lg font-semibold text-content">New show</h2>
                    <CreateShowForm
                        theatres={theatres}
                        todayKey={toDateKey(new Date(now))}
                        onCreated={handleCreated}
                    />
                </Card>

                <section className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <h2 className="text-lg font-semibold text-content">
                            Upcoming shows
                        </h2>
                        <SelectField
                            aria-label="Theatre"
                            value={listTheatreId}
                            onChange={(event) => setPickedTheatreId(event.target.value)}
                            options={theatres.map((theatre) => ({
                                value: theatre.id,
                                label: theatre.name,
                            }))}
                            containerClassName="sm:w-64"
                        />
                    </div>
                    <AdminShowList
                        theatreId={listTheatreId}
                        now={now}
                        highlightId={lastCreatedId}
                    />
                </section>
            </div>
        </div>
    )
}

export function AdminSkeleton() {
    return (
        <div className="flex flex-col gap-8">
            <Skeleton className="h-9 w-40" />
            <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
                <Skeleton className="h-[560px] rounded-2xl" />
                <Skeleton className="h-[560px] rounded-2xl" />
            </div>
        </div>
    )
}
