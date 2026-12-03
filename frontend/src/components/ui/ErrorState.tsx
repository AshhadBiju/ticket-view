import { AlertIcon, RefreshIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { getErrorMessage } from '@/lib/api/api-error'

interface ErrorStateProps {
    error: unknown
    title?: string
    onRetry?: () => void
    className?: string
}

/** Standard "something failed" block with an optional retry button. */
export function ErrorState({
    error,
    title = 'Something went wrong',
    onRetry,
    className,
}: ErrorStateProps) {
    return (
        <EmptyState
            className={className}
            icon={<AlertIcon className="text-danger" />}
            title={title}
            description={getErrorMessage(error)}
            action={
                onRetry && (
                    <Button
                        variant="outline"
                        leftIcon={<RefreshIcon size={16} />}
                        onClick={onRetry}
                    >
                        Try again
                    </Button>
                )
            }
        />
    )
}
