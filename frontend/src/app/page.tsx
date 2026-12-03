import { Container } from '@/components/layout/Container'
import { PageHeader } from '@/components/layout/PageHeader'

export default function HomePage() {
    return (
        <Container className="py-10">
            <PageHeader title="Theatres" description="Coming up next." />
        </Container>
    )
}
