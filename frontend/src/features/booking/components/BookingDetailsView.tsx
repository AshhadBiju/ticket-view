import { CheckIcon, TicketIcon } from '@/components/icons'
import { BackLink } from '@/components/layout/BackLink'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { useBooking } from '@/features/booking/api'
import { BookingStatusBadge } from '@/features/booking/components/BookingStatusBadge'
import { CancelBookingDialog } from '@/features/booking/components/CancelBookingDialog'
import { PriceSummary } from '@/features/booking/components/PriceSummary'
import { ShowSummary } from '@/features/booking/components/ShowSummary'
import { useNow } from '@/hooks/useNow'
import { isApiError } from '@/lib/api/api-error'
import { formatShowDateTime } from '@/lib/format'
import { formatPhone } from '@/lib/phone'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'

/** The ticket: confirmation after booking, and where a booking can be cancelled. */
export function BookingDetailsView({ bookingId }: { bookingId: string }) {
    const [searchParams] = useSearchParams()
    const isJustConfirmed = searchParams.get('confirmed') === '1'
    const bookingQuery = useBooking(bookingId)
    const now = useNow()
    const [isCancelOpen, setIsCancelOpen] = useState(false)

    if (bookingQuery.isPending) return <BookingDetailsSkeleton />
    if (bookingQuery.error) {
        if (isApiError(bookingQuery.error) && bookingQuery.error.code === 'NOT_FOUND') {
            return (
                <EmptyState
                    icon={<TicketIcon />}
                    title="Booking not found"
                    description="Check the link, or look up your bookings with your phone number."
                    action={<ButtonLink to="/bookings">Find my bookings</ButtonLink>}
                />
            )
        }
        return (
            <ErrorState
                error={bookingQuery.error}
                onRetry={() => bookingQuery.refetch()}
            />
        )
    }

    const booking = bookingQuery.data
    const isCancelled = booking.status === 'CANCELLED'

    return (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
            <BackLink to={`/bookings?phone=${booking.phone}`}>My bookings</BackLink>

            {isJustConfirmed && !isCancelled && (
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center gap-3 text-center"
                >
                    <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 15,
                            delay: 0.1,
                        }}
                        className="grid size-14 place-items-center rounded-full bg-success text-surface"
                    >
                        <CheckIcon size={28} />
                    </motion.span>
                    <h1 className="text-2xl font-semibold tracking-tight text-content">
                        Booking confirmed
                    </h1>
                    <p className="text-sm text-content-muted">
                        Enjoy the show! Show this ticket at the entrance.
                    </p>
                </motion.div>
            )}

            {isCancelled && (
                <Alert tone="danger" title="This booking was cancelled">
                    The seats were released. Refund details are below.
                </Alert>
            )}

            <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
                    <div>
                        <p className="text-[11px] font-medium tracking-wide text-content-subtle uppercase">
                            Booking ID
                        </p>
                        <p className="font-mono text-lg font-semibold tracking-wider text-content">
                            {booking.reference}
                        </p>
                    </div>
                    <BookingStatusBadge booking={booking} now={now} />
                </div>

                <div className="px-5 py-5 sm:px-6">
                    <ShowSummary show={booking.show} seats={booking.seats} />
                </div>

                {/* Ticket tear line */}
                <div className="relative flex items-center" aria-hidden>
                    <span className="-ml-3 size-6 rounded-full border border-border bg-background" />
                    <span className="flex-1 border-t border-dashed border-border" />
                    <span className="-mr-3 size-6 rounded-full border border-border bg-background" />
                </div>

                <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
                    <PriceSummary
                        seats={booking.seats}
                        price={booking.price}
                        refund={booking.refund}
                    />
                    <p className="text-xs text-content-muted">
                        Booked by {booking.customerName} · +91{' '}
                        {formatPhone(booking.phone)}
                    </p>
                </div>
            </Card>

            {!isCancelled && (
                <CancellationSection
                    allowed={booking.cancellation.allowed}
                    reason={booking.cancellation.reason}
                    onCancel={() => setIsCancelOpen(true)}
                />
            )}

            <CancelBookingDialog
                booking={isCancelOpen ? booking : null}
                onClose={() => setIsCancelOpen(false)}
            />

            {isJustConfirmed && (
                <ButtonLink to="/" variant="outline" className="self-center">
                    Book another show
                </ButtonLink>
            )}

            <p className="text-center text-xs text-content-subtle">
                Showtime {formatShowDateTime(booking.show.startsAt)}
            </p>
        </div>
    )
}

function CancellationSection({
    allowed,
    reason,
    onCancel,
}: {
    allowed: boolean
    reason?: string
    onCancel: () => void
}) {
    if (!allowed) {
        return (
            <p className="text-center text-sm text-content-muted">
                {reason ?? 'This booking can no longer be cancelled.'}
            </p>
        )
    }
    return (
        <Button variant="ghost" onClick={onCancel} className="self-center text-danger">
            Cancel booking
        </Button>
    )
}

function BookingDetailsSkeleton() {
    return (
        <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-[480px] rounded-2xl" />
        </div>
    )
}
