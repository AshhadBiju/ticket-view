'use client'

import { Alert } from '@/components/ui/Alert'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { useReleaseHold } from '@/features/booking/api'
import { getActiveHoldId, setActiveHoldId } from '@/features/booking/active-hold'
import { useCreateHold, useSeatMap } from '@/features/seat-map/api'
import { SeatLegend } from '@/features/seat-map/components/SeatLegend'
import { SeatMap } from '@/features/seat-map/components/SeatMap'
import { SelectionBar } from '@/features/seat-map/components/SelectionBar'
import { useSeatSelection } from '@/features/seat-map/hooks/useSeatSelection'
import { SeatViewPanel } from '@/features/seat-view/components/SeatViewPanel'
import { BEST_VIEW_SCORE } from '@/features/seat-view/lib/viewing-metrics'
import { findBestSeat, getAllSeatMetrics } from '@/features/seat-view/lib/seat-scores'
import { ShowHeader } from '@/features/shows/components/ShowHeader'
import { useNow } from '@/hooks/useNow'
import { getErrorMessage, isApiError } from '@/lib/api/api-error'
import { useToast } from '@/providers/ToastProvider'
import type { SeatStatus } from '@/types/show'
import type { Seat } from '@/types/theatre'
import { useRouter } from 'next/navigation'
import { useCallback, useMemo, useState } from 'react'

const NO_STATUS: Record<string, SeatStatus> = {}
const CONFLICT_FLASH_MS = 2_000

/**
 * Seat selection page: live seat map, 3D view from the seat, and the booking bar.
 * Data refreshes every few seconds (see useSeatMap) so seats taken by others appear.
 */
export function SeatSelectionView({ showId }: { showId: string }) {
    const router = useRouter()
    const toast = useToast()
    const now = useNow(10_000)

    const seatMapQuery = useSeatMap(showId)
    const createHoldMutation = useCreateHold(showId)
    const releaseHoldMutation = useReleaseHold()

    const data = seatMapQuery.data
    const seatStatus = data?.seatStatus ?? NO_STATUS
    const maxSeats = data?.maxSeatsPerBooking ?? 10
    const selection = useSeatSelection(seatStatus, maxSeats)

    const [pickedPreviewId, setPickedPreviewId] = useState<string | null>(null)
    const [showBestZone, setShowBestZone] = useState(true)
    const [conflictIds, setConflictIds] = useState<Set<string>>(new Set())

    // Query results keep the same object while unchanged, so this only recalculates
    // when the theatre itself changes, not on every seat refresh.
    const theatre = data?.theatre
    const seatMetrics = useMemo(
        () => (theatre ? getAllSeatMetrics(theatre) : null),
        [theatre]
    )
    const allSeats = useMemo(
        () => theatre?.layout.rows.flatMap((row) => row.seats) ?? [],
        [theatre]
    )

    const handlePreview = useCallback((seat: Seat) => setPickedPreviewId(seat.id), [])

    const { toggle } = selection
    const handleToggle = useCallback(
        (seat: Seat) => {
            setPickedPreviewId(seat.id)
            if (toggle(seat.id) === 'limit-reached') {
                toast.info({
                    title: `You can book up to ${maxSeats} seats at a time`,
                    description: 'Remove a seat to pick a different one.',
                })
            }
        },
        [toggle, toast, maxSeats]
    )

    if (seatMapQuery.isPending) return <SeatSelectionSkeleton />
    if (seatMapQuery.error || !data || !seatMetrics) {
        return (
            <ErrorState
                error={seatMapQuery.error}
                title="Could not load seats"
                onRetry={() => seatMapQuery.refetch()}
            />
        )
    }

    const { show, theatre: currentTheatre } = data
    const seatById = new Map(allSeats.map((seat) => [seat.id, seat]))
    const tierById = new Map(currentTheatre.layout.tiers.map((tier) => [tier.id, tier]))

    const availableSeats = allSeats.filter((seat) => seatStatus[seat.id] === 'AVAILABLE')
    const bestAvailableSeat = findBestSeat(availableSeats, seatMetrics)
    const bestZoneIds = showBestZone
        ? new Set(
              allSeats
                  .filter((seat) => seatMetrics.get(seat.id)!.score >= BEST_VIEW_SCORE)
                  .map((seat) => seat.id)
          )
        : null

    const hasStarted = new Date(show.startsAt).getTime() <= now
    const isSoldOut = availableSeats.length === 0 && selection.validIds.length === 0

    const previewSeat =
        seatById.get(pickedPreviewId ?? '') ??
        seatById.get(selection.validIds.at(-1) ?? '') ??
        bestAvailableSeat ??
        allSeats[0]

    const selectedSeats = selection.validIds.map((id) => {
        const seat = seatById.get(id)!
        return { id, label: seat.label, price: tierById.get(seat.tierId)!.price }
    })

    const handleProceed = async () => {
        // If the user came back to change seats, free their previous hold first.
        const previousHoldId = getActiveHoldId(showId)
        if (previousHoldId) {
            await releaseHoldMutation.mutateAsync(previousHoldId).catch(() => undefined)
        }

        createHoldMutation.mutate(selection.validIds, {
            onSuccess: (hold) => {
                setActiveHoldId(showId, hold.id)
                selection.clear()
                router.push(`/checkout/${hold.id}`)
            },
            onError: (error) => {
                if (isApiError(error) && error.code === 'SEATS_UNAVAILABLE') {
                    const takenIds = error.details?.seatIds ?? []
                    selection.remove(takenIds)
                    setConflictIds(new Set(takenIds))
                    window.setTimeout(() => setConflictIds(new Set()), CONFLICT_FLASH_MS)
                    toast.error({
                        title: 'Some seats were just taken',
                        description: `${error.message} Please pick other seats.`,
                    })
                } else {
                    toast.error({
                        title: 'Could not reserve seats',
                        description: getErrorMessage(error),
                    })
                }
                seatMapQuery.refetch()
            },
        })
    }

    return (
        <div className="flex flex-col gap-6 pb-36">
            <ShowHeader show={show} theatre={currentTheatre} />

            {hasStarted && (
                <Alert
                    tone="danger"
                    title="This show has already started"
                    action={
                        <ButtonLink
                            href={`/theatres/${currentTheatre.id}`}
                            size="sm"
                            variant="outline"
                        >
                            Other show times
                        </ButtonLink>
                    }
                >
                    Booking is closed for this show.
                </Alert>
            )}
            {!hasStarted && isSoldOut && (
                <Alert
                    tone="warning"
                    title="This show is sold out"
                    action={
                        <ButtonLink
                            href={`/theatres/${currentTheatre.id}`}
                            size="sm"
                            variant="outline"
                        >
                            Other show times
                        </ButtonLink>
                    }
                >
                    Seats held by others may free up in a few minutes if they do not
                    complete their booking.
                </Alert>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_460px]">
                <section
                    aria-label="Seat map"
                    className="order-2 flex flex-col gap-6 rounded-3xl border border-border bg-surface p-4 sm:p-6 lg:order-1"
                >
                    <SeatLegend
                        showBestZone={showBestZone}
                        onToggleBestZone={() => setShowBestZone((value) => !value)}
                        freeSeats={availableSeats.length}
                        totalSeats={allSeats.length}
                    />
                    <SeatMap
                        theatre={currentTheatre}
                        seatStatus={seatStatus}
                        selectedIds={new Set(selection.validIds)}
                        previewSeatId={previewSeat?.id ?? null}
                        bestZoneIds={bestZoneIds}
                        conflictIds={conflictIds}
                        isDisabled={hasStarted}
                        onToggleSeat={handleToggle}
                        onPreviewSeat={handlePreview}
                    />
                </section>

                <aside className="order-1 lg:sticky lg:top-20 lg:order-2">
                    <SeatViewPanel
                        theatre={currentTheatre}
                        movieTitle={show.movie.title}
                        seatStatus={seatStatus}
                        selectedIds={selection.validIds}
                        previewSeat={previewSeat}
                        metrics={previewSeat ? seatMetrics.get(previewSeat.id)! : null}
                        bestSeat={bestAvailableSeat}
                        onPreviewSeat={handlePreview}
                    />
                </aside>
            </div>

            <SelectionBar
                seats={selectedSeats}
                lostSeatLabels={selection.lostIds.map(
                    (id) => seatById.get(id)?.label ?? id
                )}
                onDismissLost={() => selection.remove(selection.lostIds)}
                glassesFeePerSeat={show.glassesFee}
                maxSeats={maxSeats}
                isProceeding={
                    createHoldMutation.isPending || releaseHoldMutation.isPending
                }
                onProceed={handleProceed}
            />
        </div>
    )
}

export function SeatSelectionSkeleton() {
    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-9 w-72" />
                <Skeleton className="h-4 w-96 max-w-full" />
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_460px]">
                <Skeleton className="order-2 h-[520px] rounded-3xl lg:order-1" />
                <Skeleton className="order-1 h-[420px] rounded-3xl lg:order-2" />
            </div>
        </div>
    )
}
