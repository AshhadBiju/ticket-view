import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

interface EmptyStateProps {
    icon?: ReactNode
    title: string
    description?: ReactNode
    /** Usually a <Button> or <ButtonLink>. */
    action?: ReactNode
    className?: string
}

export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center px-6 py-14 text-center',
                className
            )}
        >
            {icon && (
                <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-surface-muted text-content-muted">
                    {icon}
                </div>
            )}
            <h2 className="text-base font-semibold text-content">{title}</h2>
            {description && (
                <p className="mt-1 max-w-sm text-sm text-content-muted">{description}</p>
            )}
            {action && <div className="mt-5">{action}</div>}
        </div>
    )
}
