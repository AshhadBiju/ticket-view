import { Container } from '@/components/layout/Container'
import {
    MyBookingsSkeleton,
    MyBookingsView,
} from '@/features/my-bookings/components/MyBookingsView'
import { Suspense } from 'react'

export const metadata = { title: 'My bookings' }

export default function MyBookingsPage() {
    return (
        <Container className="py-8 sm:py-12">
            {/* Reads ?phone= from the URL, which requires a Suspense boundary. */}
            <Suspense fallback={<MyBookingsSkeleton />}>
                <MyBookingsView />
            </Suspense>
        </Container>
    )
}
