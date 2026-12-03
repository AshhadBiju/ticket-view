'use client'

import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useCancelBooking } from '@/features/booking/api'
import { formatCurrency, formatShowDateTime, formatTime } from '@/lib/format'
import { getErrorMessage } from '@/lib/api/api-error'
import { useToast } from '@/providers/ToastProvider'
import type { Booking } from '@/types/booking'

interface CancelBookingDialogProps {
    booking: Booking | null
    onClose: () => void
}

/** Confirms a cancellation and shows exactly how much will be refunded. */
export function CancelBookingDialog({ booking, onClose }: CancelBookingDialogProps) {
    const toast = useToast()
    const cancelBooking = useCancelBooking()

    const handleConfirm = () => {
        if (!booking) return
        cancelBooking.mutate(
            { bookingId: booking.id, phone: booking.phone },
            {
                onSuccess: (cancelled) => {
                    toast.success({
                        title: 'Booking cancelled',
                        description: `${formatCurrency(cancelled.refund?.amount ?? 0)} will be refunded. Your seats are now free for others.`,
                    })
                    onClose()
                },
                onError: (error) => {
                    toast.error({
                        title: 'Could not cancel',
                        description: getErrorMessage(error),
                    })
                    onClose()
                },
            }
        )
    }

    const policy = booking?.cancellation

    return (
        <Modal
            isOpen={Boolean(booking)}
            onClose={onClose}
            isDismissible={!cancelBooking.isPending}
            title="Cancel this booking?"
            description={
                booking &&
                `${booking.show.movie.title} · ${formatShowDateTime(booking.show.startsAt)} · ${booking.seats.map((seat) => seat.label).join(', ')}`
            }
            footer={
                <>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={cancelBooking.isPending}
                    >
                        Keep booking
                    </Button>
                    <Button
                        variant="danger"
                        onClick={handleConfirm}
                        isLoading={cancelBooking.isPending}
                    >
                        Cancel booking
                    </Button>
                </>
            }
        >
            {booking && policy && (
                <div className="flex flex-col gap-4">
                    <dl className="flex flex-col gap-2 rounded-2xl bg-surface-muted p-4 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-content-muted">Amount paid</dt>
                            <dd className="text-content tabular-nums">
                                {formatCurrency(booking.price.total)}
                            </dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-content-muted">Processing fee</dt>
                            <dd className="text-content tabular-nums">
                                − {formatCurrency(policy.processingFee)}
                            </dd>
                        </div>
                        <div className="flex justify-between border-t border-border pt-2">
                            <dt className="font-semibold text-content">You get back</dt>
                            <dd className="font-semibold text-success tabular-nums">
                                {formatCurrency(policy.refundAmount)}
                            </dd>
                        </div>
                    </dl>
                    <p className="text-xs text-content-muted">
                        Cancellations are accepted until {formatTime(policy.cutoffAt)} (20
                        minutes before the show). This cannot be undone.
                    </p>
                </div>
            )}
        </Modal>
    )
}
