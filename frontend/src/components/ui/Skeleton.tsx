import { cn } from '@/lib/cn'

/** Grey placeholder block shown while content loads. Size it with className. */
export function Skeleton({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={cn('animate-pulse rounded-lg bg-surface-muted', className)}
        />
    )
}
