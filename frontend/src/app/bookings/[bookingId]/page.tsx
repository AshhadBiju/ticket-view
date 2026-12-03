import { Container } from '@/components/layout/Container'
import {
    BookingDetailsSkeleton,
    BookingDetailsView,
} from '@/features/booking/components/BookingDetailsView'
import { Suspense } from 'react'

export const metadata = { title: 'Your ticket' }

export default function BookingPage({ params }: PageProps<'/bookings/[bookingId]'>) {
    return (
        <Container className="py-8 sm:py-12">
            <Suspense fallback={<BookingDetailsSkeleton />}>
                {params.then(({ bookingId }) => (
                    <BookingDetailsView bookingId={bookingId} />
                ))}
            </Suspense>
        </Container>
    )
}
