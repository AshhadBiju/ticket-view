import { FilmIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { EmptyState } from '@/components/ui/EmptyState'

export default function NotFound() {
    return (
        <Container className="py-16">
            <EmptyState
                icon={<FilmIcon />}
                title="Page not found"
                description="This page does not exist. It may have been moved or the link is wrong."
                action={<ButtonLink href="/">Browse theatres</ButtonLink>}
            />
        </Container>
    )
}
