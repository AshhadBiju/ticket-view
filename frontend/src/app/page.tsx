import { Container } from '@/components/layout/Container'
import { PageHeader } from '@/components/layout/PageHeader'
import {
    TheatreList,
    TheatreListSkeleton,
} from '@/features/theatres/components/TheatreList'
import { Suspense } from 'react'

export default function HomePage() {
    return (
        <Container className="flex flex-col gap-8 py-8 sm:py-12">
            <PageHeader
                title="Pick a theatre"
                description="Every screen is different. See the real screen size, then preview the view from your seat before you book."
            />
            <Suspense fallback={<TheatreListSkeleton />}>
                <TheatreList />
            </Suspense>
        </Container>
    )
}
