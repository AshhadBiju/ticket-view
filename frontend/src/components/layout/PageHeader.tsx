import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

interface PageHeaderProps {
    title: ReactNode
    description?: ReactNode
    /** Small line above the title, e.g. a back link or breadcrumb. */
    eyebrow?: ReactNode
    /** Buttons or badges on the right. */
    actions?: ReactNode
    className?: string
}

export function PageHeader({
    title,
    description,
    eyebrow,
    actions,
    className,
}: PageHeaderProps) {
    return (
        <div
            className={cn(
                'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
                className
            )}
        >
            <div className="min-w-0">
                {eyebrow && <div className="mb-2">{eyebrow}</div>}
                <h1 className="text-2xl font-semibold tracking-tight text-balance text-content sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <div className="mt-1.5 text-sm text-content-muted sm:text-base">
                        {description}
                    </div>
                )}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
    )
}
