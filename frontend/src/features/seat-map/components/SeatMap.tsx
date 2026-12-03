'use client'

import { SeatButton } from '@/features/seat-map/components/SeatButton'
import { getScreenFormat } from '@/features/screen/screen-formats'
import { formatCurrency } from '@/lib/format'
import type { SeatStatus } from '@/types/show'
import type { Seat, SeatRow, Theatre } from '@/types/theatre'
import { useEffect, useRef } from 'react'

interface SeatMapProps {
    theatre: Theatre
    seatStatus: Record<string, SeatStatus>
    selectedIds: Set<string>
    previewSeatId: string | null
    bestZoneIds: Set<string> | null
    conflictIds: Set<string>
    isDisabled: boolean
    onToggleSeat: (seat: Seat) => void
    onPreviewSeat: (seat: Seat) => void
}

const ROW_LABEL_WIDTH = '1.5rem'
const GAP_PX = 4

/**
 * Seat size that fits the card's width (100cqw = width of the @container parent),
 * between 20px and 34px. Below 20px the map scrolls sideways instead.
 */
function seatSize(columns: number) {
    const available = `100cqw - 2 * ${ROW_LABEL_WIDTH} - ${(columns + 1) * GAP_PX}px`
    return `clamp(20px, calc((${available}) / ${columns}), 34px)`
}

/**
 * The seat layout, drawn like BookMyShow: back rows at the top, screen at the bottom.
 * Each price tier gets a header. Missing grid columns are aisles.
 */
export function SeatMap({
    theatre,
    seatStatus,
    selectedIds,
    previewSeatId,
    bestZoneIds,
    conflictIds,
    isDisabled,
    onToggleSeat,
    onPreviewSeat,
}: SeatMapProps) {
    const { layout, screen } = theatre
    const rowsBackToFront = [...layout.rows].reverse()
    const tierById = new Map(layout.tiers.map((tier) => [tier.id, tier]))

    const isFirstRowOfTier = (row: SeatRow, index: number) =>
        index === 0 || rowsBackToFront[index - 1].tierId !== row.tierId

    // On narrow screens the map scrolls sideways; start in the middle (the best seats).
    const scrollRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const element = scrollRef.current
        if (element) element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2
    }, [layout.columns])

    return (
        <div ref={scrollRef} className="@container overflow-x-auto pb-2">
            <div className="mx-auto w-max">
                <div
                    className="grid gap-y-1.5"
                    style={{
                        columnGap: GAP_PX,
                        gridTemplateColumns: `${ROW_LABEL_WIDTH} repeat(${layout.columns}, ${seatSize(layout.columns)}) ${ROW_LABEL_WIDTH}`,
                    }}
                >
                    {rowsBackToFront.map((row, index) => {
                        const tier = tierById.get(row.tierId)!
                        const seatsByColumn = new Map(
                            row.seats.map((seat) => [seat.column, seat])
                        )

                        return (
                            <div key={row.label} className="contents">
                                {isFirstRowOfTier(row, index) && (
                                    <div className="col-span-full mt-4 mb-1 flex items-center gap-3 text-xs font-medium text-content-muted first:mt-0">
                                        <span className="tracking-wide uppercase">
                                            {tier.name}
                                        </span>
                                        <span className="text-content">
                                            {formatCurrency(tier.price)}
                                        </span>
                                        <span className="h-px flex-1 bg-border" />
                                    </div>
                                )}

                                <RowLabel label={row.label} />
                                {Array.from({ length: layout.columns }, (_, column) => {
                                    const seat = seatsByColumn.get(column)
                                    if (!seat) return <div key={column} aria-hidden />

                                    return (
                                        <SeatButton
                                            key={seat.id}
                                            seat={seat}
                                            status={seatStatus[seat.id] ?? 'BOOKED'}
                                            tierName={tier.name}
                                            price={tier.price}
                                            isSelected={selectedIds.has(seat.id)}
                                            isPreviewed={previewSeatId === seat.id}
                                            isBestZone={
                                                bestZoneIds?.has(seat.id) ?? false
                                            }
                                            isConflict={conflictIds.has(seat.id)}
                                            isDisabled={isDisabled}
                                            onToggle={onToggleSeat}
                                            onPreview={onPreviewSeat}
                                        />
                                    )
                                })}
                                <RowLabel label={row.label} />
                            </div>
                        )
                    })}
                </div>

                <ScreenIndicator label={getScreenFormat(screen.format).label} />
            </div>
        </div>
    )
}

function RowLabel({ label }: { label: string }) {
    return (
        <span
            aria-hidden
            className="grid place-items-center text-[11px] font-medium text-content-subtle"
        >
            {label}
        </span>
    )
}

function ScreenIndicator({ label }: { label: string }) {
    return (
        <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-2 px-6">
            <svg viewBox="0 0 400 24" className="w-full text-accent" aria-hidden>
                <defs>
                    <linearGradient id="screen-glow" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <path d="M4 20 Q200 -4 396 20 L396 24 L4 24 Z" fill="url(#screen-glow)" />
                <path
                    d="M4 20 Q200 -4 396 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
            </svg>
            <p className="text-[11px] font-medium tracking-[0.2em] text-content-subtle uppercase">
                {label} screen this way
            </p>
        </div>
    )
}
