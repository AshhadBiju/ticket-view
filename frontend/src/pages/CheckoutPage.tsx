import { Container } from '@/components/layout/Container'
import { CheckoutView } from '@/features/booking/components/CheckoutView'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useRouteParam } from '@/hooks/useRouteParam'

/** /checkout/:holdId */
export function CheckoutPage() {
    usePageTitle('Checkout')
    const holdId = useRouteParam('holdId')

    return (
        <Container className="max-w-5xl py-8 sm:py-12">
            {/* key: each hold gets its own idempotency key and form state. */}
            <CheckoutView key={holdId} holdId={holdId} />
        </Container>
    )
}
