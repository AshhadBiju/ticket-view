'use client'

import { AlertIcon, ArrowRightIcon, GlassesIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { Button } from '@/components/ui/Button'
import { formatCurrency, pluralize } from '@/lib/format'
import { AnimatePresence, motion } from 'motion/react'

export interface SelectedSeatSummary {
    id: string
    label: string
    price: number
}

interface SelectionBarProps {
    seats: SelectedSeatSummary[]
    /** Labels of picked seats someone else booked in the meantime. */
    lostSeatLabels: string[]
    onDismissLost: () => void
    glassesFeePerSeat: number
    maxSeats: number
    isProceeding: boolean
    onProceed: () => void
}

/** Sticky footer with the picked seats, the total and the "Book" button. */
export function SelectionBar({
    seats,
    lostSeatLabels,
    onDismissLost,
    glassesFeePerSeat,
    maxSeats,
    isProceeding,
    onProceed,
}: SelectionBarProps) {
    const tickets = seats.reduce((sum, seat) => sum + seat.price, 0)
    const glasses = glassesFeePerSeat * seats.length
    const isVisible = seats.length > 0 || lostSeatLabels.length > 0

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                    className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface-raised/95 pb-[env(safe-area-inset-bottom)] shadow-pop backdrop-blur-xl"
                >
                    {lostSeatLabels.length > 0 && (
                        <div role="alert" className="bg-danger-soft text-danger">
                            <Container className="flex items-center justify-between gap-3 py-2 text-sm">
                                <span className="flex items-center gap-2">
                                    <AlertIcon size={16} />
                                    {lostSeatLabels.join(', ')}{' '}
                                    {lostSeatLabels.length === 1 ? 'was' : 'were'} just
                                    booked by someone else and removed from your
                                    selection.
                                </span>
                                <button
                                    type="button"
                                    onClick={onDismissLost}
                                    className="shrink-0 font-medium underline underline-offset-2"
                                >
                                    OK
                                </button>
                            </Container>
                        </div>
                    )}

                    {seats.length > 0 && (
                        <Container className="flex items-center justify-between gap-4 py-3 sm:py-4">
                            <div className="min-w-0">
                                <p className="text-xs text-content-muted">
                                    {pluralize(seats.length, 'seat')} · max {maxSeats}
                                </p>
                                <p className="truncate text-sm font-semibold text-content sm:text-base">
                                    {seats.map((seat) => seat.label).join(', ')}
                                </p>
                                {glasses > 0 && (
                                    <p className="flex items-center gap-1 text-xs text-content-muted">
                                        <GlassesIcon size={13} />
                                        Includes {formatCurrency(glasses)} for 3D glasses
                                    </p>
                                )}
                            </div>

                            <Button
                                size="lg"
                                isLoading={isProceeding}
                                onClick={onProceed}
                                rightIcon={<ArrowRightIcon size={18} />}
                                className="shrink-0"
                            >
                                Book · {formatCurrency(tickets + glasses)}
                            </Button>
                        </Container>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    )
}
