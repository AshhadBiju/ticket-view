import { FilmIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { EmptyState } from '@/components/ui/EmptyState'
import { usePageTitle } from '@/hooks/usePageTitle'

/** Any URL that does not match a route. */
export function NotFoundPage() {
    usePageTitle('Page not found')

    return (
        <Container className="py-16">
            <EmptyState
                icon={<FilmIcon />}
                title="Page not found"
                description="This page does not exist. It may have been moved or the link is wrong."
                action={<ButtonLink to="/">Browse theatres</ButtonLink>}
            />
        </Container>
    )
}
