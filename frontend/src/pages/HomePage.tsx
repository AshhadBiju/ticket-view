import { Container } from '@/components/layout/Container'
import { PageHeader } from '@/components/layout/PageHeader'
import { TheatreList } from '@/features/theatres/components/TheatreList'
import { usePageTitle } from '@/hooks/usePageTitle'

export function HomePage() {
    usePageTitle()

    return (
        <Container className="flex flex-col gap-8 py-8 sm:py-12">
            <PageHeader
                title="Pick a theatre"
                description="Every screen is different. See the real screen size, then preview the view from your seat before you book."
            />
            <TheatreList />
        </Container>
    )
}
