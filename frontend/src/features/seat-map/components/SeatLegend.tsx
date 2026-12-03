import { cn } from '@/lib/cn'

interface SeatLegendProps {
    showBestZone: boolean
    onToggleBestZone: () => void
    freeSeats: number
    totalSeats: number
}

const LEGEND_ITEMS = [
    {
        label: 'Available',
        className: 'bg-seat-available border-seat-available-border border',
    },
    { label: 'Selected', className: 'bg-accent' },
    { label: 'Being booked', className: 'bg-seat-held bg-stripes' },
    { label: 'Sold', className: 'bg-seat-sold' },
]

export function SeatLegend({
    showBestZone,
    onToggleBestZone,
    freeSeats,
    totalSeats,
}: SeatLegendProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-content-muted">
                {LEGEND_ITEMS.map((item) => (
                    <li key={item.label} className="flex items-center gap-1.5">
                        <span className={cn('size-3.5 rounded-[4px]', item.className)} />
                        {item.label}
                    </li>
                ))}
                <li>
                    <button
                        type="button"
                        aria-pressed={showBestZone}
                        onClick={onToggleBestZone}
                        className={cn(
                            'flex items-center gap-1.5 rounded-full px-2 py-1 transition-colors',
                            showBestZone
                                ? 'bg-seat-best-zone/15 text-content'
                                : 'hover:bg-surface-muted'
                        )}
                    >
                        <span className="size-3.5 rounded-[4px] border border-seat-best-zone bg-seat-best-zone/10" />
                        Best view zone
                    </button>
                </li>
            </ul>
            <p className="text-xs text-content-subtle tabular-nums">
                {freeSeats} of {totalSeats} seats free
            </p>
        </div>
    )
}
