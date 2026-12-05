import { Container } from '@/components/layout/Container'
import { TheatreShowsView } from '@/features/shows/components/TheatreShowsView'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useRouteParam } from '@/hooks/useRouteParam'

/** /theatres/:theatreId */
export function TheatrePage() {
    usePageTitle('Shows')
    const theatreId = useRouteParam('theatreId')

    return (
        <Container className="py-8 sm:py-12">
            {/* key: start fresh when moving to another theatre. */}
            <TheatreShowsView key={theatreId} theatreId={theatreId} />
        </Container>
    )
}
