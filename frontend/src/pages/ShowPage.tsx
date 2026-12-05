import { Container } from '@/components/layout/Container'
import { SeatSelectionView } from '@/features/seat-map/components/SeatSelectionView'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useRouteParam } from '@/hooks/useRouteParam'

/** /shows/:showId */
export function ShowPage() {
    usePageTitle('Select seats')
    const showId = useRouteParam('showId')

    return (
        <Container className="py-6 sm:py-10">
            {/* key: a different show must not keep the previous show's selected seats. */}
            <SeatSelectionView key={showId} showId={showId} />
        </Container>
    )
}
