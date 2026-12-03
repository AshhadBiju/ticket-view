import { Container } from '@/components/layout/Container'
import {
    CheckoutSkeleton,
    CheckoutView,
} from '@/features/booking/components/CheckoutView'
import { Suspense } from 'react'

export const metadata = { title: 'Checkout' }

export default function CheckoutPage({ params }: PageProps<'/checkout/[holdId]'>) {
    return (
        <Container className="max-w-5xl py-8 sm:py-12">
            <Suspense fallback={<CheckoutSkeleton />}>
                {params.then(({ holdId }) => (
                    <CheckoutView holdId={holdId} />
                ))}
            </Suspense>
        </Container>
    )
}
