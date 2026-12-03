import { Badge } from '@/components/ui/Badge'
import type { Booking } from '@/types/booking'

interface BookingStatusBadgeProps {
    booking: Booking
    now: number
}

/** Confirmed / Cancelled / Completed (show already ended). */
export function BookingStatusBadge({ booking, now }: BookingStatusBadgeProps) {
    if (booking.status === 'CANCELLED') return <Badge tone="danger">Cancelled</Badge>
    if (new Date(booking.show.endsAt).getTime() <= now) return <Badge>Completed</Badge>
    return <Badge tone="success">Confirmed</Badge>
}
