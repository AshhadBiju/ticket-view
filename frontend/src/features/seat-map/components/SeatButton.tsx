'use client'

import { cn } from '@/lib/cn'
import { formatCurrency } from '@/lib/format'
import type { SeatStatus } from '@/types/show'
import type { Seat } from '@/types/theatre'
import { motion } from 'motion/react'
import { memo } from 'react'

interface SeatButtonProps {
    seat: Seat
    status: SeatStatus
    tierName: string
    price: number
    isSelected: boolean
    /** The seat shown in the 3D view panel. */
    isPreviewed: boolean
    /** Highlighted as part of the best view zone. */
    isBestZone: boolean
    /** Just lost to another user; flashes red. */
    isConflict: boolean
    isDisabled: boolean
    onToggle: (seat: Seat) => void
    onPreview: (seat: Seat) => void
}

function getAccessibleLabel({
    seat,
    status,
    tierName,
    price,
    isSelected,
}: Pick<SeatButtonProps, 'seat' | 'status' | 'tierName' | 'price' | 'isSelected'>) {
    const state = isSelected
        ? 'selected'
        : status === 'AVAILABLE'
          ? 'available'
          : status === 'HELD'
            ? 'being booked by someone else'
            : 'sold'
    return `Seat ${seat.label}, ${tierName} ${formatCurrency(price)}, ${state}`
}

/**
 * One seat. Unavailable seats use aria-disabled (not `disabled`) so they can
 * still be hovered or focused to preview their view in 3D.
 */
function SeatButtonComponent(props: SeatButtonProps) {
    const {
        seat,
        status,
        isSelected,
        isPreviewed,
        isBestZone,
        isConflict,
        isDisabled,
        onToggle,
        onPreview,
    } = props
    const isTaken = status !== 'AVAILABLE' && !isSelected
    const isUnavailable = isTaken || isDisabled

    return (
        <motion.button
            type="button"
            aria-label={getAccessibleLabel(props)}
            aria-pressed={isSelected}
            aria-disabled={isUnavailable}
            title={seat.label}
            onClick={() => !isUnavailable && onToggle(seat)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && onPreview(seat)}
            onFocus={() => onPreview(seat)}
            whileTap={isUnavailable ? undefined : { scale: 0.85 }}
            animate={
                isConflict
                    ? { scale: [1, 1.25, 1], transition: { duration: 0.5, repeat: 2 } }
                    : { scale: isSelected ? 1.06 : 1 }
            }
            className={cn(
                'relative grid aspect-square w-full place-items-center rounded-[7px_7px_4px_4px] border text-[10px] font-semibold tabular-nums transition-colors duration-150',
                // Available
                status === 'AVAILABLE' &&
                    !isSelected &&
                    'border-seat-available-border bg-seat-available text-transparent',
                status === 'AVAILABLE' &&
                    !isSelected &&
                    !isDisabled &&
                    'hover:border-accent hover:text-accent',
                isBestZone &&
                    status === 'AVAILABLE' &&
                    !isSelected &&
                    'border-seat-best-zone bg-seat-best-zone/10',
                // Someone else is checking out with this seat: striped.
                status === 'HELD' &&
                    !isSelected &&
                    'border-transparent bg-seat-held bg-stripes text-transparent',
                // Sold: flat filled, no border.
                status === 'BOOKED' &&
                    !isSelected &&
                    'border-transparent bg-seat-sold text-transparent',
                isSelected && 'border-accent bg-accent text-accent-foreground shadow-sm',
                isConflict && 'border-danger bg-danger text-white',
                isUnavailable ? 'cursor-not-allowed' : 'cursor-pointer',
                isPreviewed && 'ring-2 ring-content ring-offset-1 ring-offset-surface'
            )}
        >
            {seat.number}
        </motion.button>
    )
}

/** Memoised: a seat map can have 300 seats and only a few change per update. */
export const SeatButton = memo(SeatButtonComponent)
