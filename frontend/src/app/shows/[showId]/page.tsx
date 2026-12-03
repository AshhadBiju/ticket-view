import { Container } from '@/components/layout/Container'
import {
    SeatSelectionSkeleton,
    SeatSelectionView,
} from '@/features/seat-map/components/SeatSelectionView'
import { Suspense } from 'react'

export const metadata = { title: 'Select seats' }

export default function ShowPage({ params }: PageProps<'/shows/[showId]'>) {
    return (
        <Container className="py-6 sm:py-10">
            <Suspense fallback={<SeatSelectionSkeleton />}>
                {params.then(({ showId }) => (
                    <SeatSelectionView showId={showId} />
                ))}
            </Suspense>
        </Container>
    )
}
