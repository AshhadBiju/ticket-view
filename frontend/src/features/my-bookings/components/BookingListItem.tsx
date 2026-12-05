import { ArrowRightIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { BookingStatusBadge } from '@/features/booking/components/BookingStatusBadge'
import { ScreenFormatBadge } from '@/features/screen/ScreenFormatBadge'
import { cn } from '@/lib/cn'
import { formatCurrency, formatShowDateTime } from '@/lib/format'
import type { Booking } from '@/types/booking'
import { Link } from 'react-router'

interface BookingListItemProps {
    booking: Booking
    now: number
    onCancel: (booking: Booking) => void
}

export function BookingListItem({ booking, now, onCancel }: BookingListItemProps) {
    const isCancelled = booking.status === 'CANCELLED'

    return (
        <article
            className={cn(
                'flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center',
                isCancelled && 'opacity-75'
            )}
        >
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-content">
                        {booking.show.movie.title}
                    </h3>
                    <BookingStatusBadge booking={booking} now={now} />
                    <ScreenFormatBadge format={booking.show.theatre.screen.format} />
                </div>
                <p className="mt-1 text-sm text-content-muted">
                    {formatShowDateTime(booking.show.startsAt)} ·{' '}
                    {booking.show.theatre.name}
                </p>
                <p className="mt-1 text-sm text-content">
                    Seats {booking.seats.map((seat) => seat.label).join(', ')} ·{' '}
                    <span className="tabular-nums">
                        {formatCurrency(booking.price.total)}
                    </span>
                    {booking.refund && (
                        <span className="text-success">
                            {' '}
                            · refunded {formatCurrency(booking.refund.amount)}
                        </span>
                    )}
                </p>
            </div>

            <div className="flex items-center gap-2 sm:shrink-0">
                {booking.cancellation.allowed && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-danger"
                        onClick={() => onCancel(booking)}
                    >
                        Cancel
                    </Button>
                )}
                <Link
                    to={`/bookings/${booking.id}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-accent"
                >
                    View ticket <ArrowRightIcon size={15} />
                </Link>
            </div>
        </article>
    )
}
