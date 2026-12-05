import { Container } from '@/components/layout/Container'
import { MyBookingsView } from '@/features/my-bookings/components/MyBookingsView'
import { usePageTitle } from '@/hooks/usePageTitle'

/** /bookings?phone=9876543210 */
export function MyBookingsPage() {
    usePageTitle('My bookings')

    return (
        <Container className="py-8 sm:py-12">
            <MyBookingsView />
        </Container>
    )
}
