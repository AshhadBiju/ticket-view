import { Container } from '@/components/layout/Container'
import { BookingDetailsView } from '@/features/booking/components/BookingDetailsView'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useRouteParam } from '@/hooks/useRouteParam'

/** /bookings/:bookingId (add ?confirmed=1 right after booking to show the success header) */
export function BookingPage() {
    usePageTitle('Your ticket')
    const bookingId = useRouteParam('bookingId')

    return (
        <Container className="py-8 sm:py-12">
            <BookingDetailsView key={bookingId} bookingId={bookingId} />
        </Container>
    )
}
