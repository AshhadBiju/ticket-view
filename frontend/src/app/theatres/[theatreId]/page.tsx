import { Container } from '@/components/layout/Container'
import {
    TheatreShowsSkeleton,
    TheatreShowsView,
} from '@/features/shows/components/TheatreShowsView'
import { Suspense } from 'react'

export const metadata = { title: 'Shows' }

export default function TheatrePage({ params }: PageProps<'/theatres/[theatreId]'>) {
    return (
        <Container className="py-8 sm:py-12">
            {/* Params are only known at request time, so they are read inside Suspense. */}
            <Suspense fallback={<TheatreShowsSkeleton />}>
                {params.then(({ theatreId }) => (
                    <TheatreShowsView theatreId={theatreId} />
                ))}
            </Suspense>
        </Container>
    )
}
