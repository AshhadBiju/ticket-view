'use client'

import { Container } from '@/components/layout/Container'
import { ErrorState } from '@/components/ui/ErrorState'

/** Last-resort error page for unexpected crashes in any page. */
export default function GlobalError({
    error,
    reset,
}: {
    error: Error
    reset: () => void
}) {
    return (
        <Container className="py-16">
            <ErrorState error={error} title="This page crashed" onRetry={reset} />
        </Container>
    )
}
