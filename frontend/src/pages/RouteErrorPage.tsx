import { Container } from '@/components/layout/Container'
import { ErrorState } from '@/components/ui/ErrorState'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useRouteError } from 'react-router'

/**
 * Last-resort error page for unexpected crashes while rendering a page.
 * The navbar stays visible because this renders inside the root layout.
 */
export function RouteErrorPage() {
    usePageTitle('Something went wrong')
    const error = useRouteError()

    return (
        <Container className="py-16">
            <ErrorState
                error={error}
                title="This page crashed"
                onRetry={() => window.location.reload()}
            />
        </Container>
    )
}
