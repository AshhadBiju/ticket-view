import { cn } from '@/lib/cn'
import type { HTMLAttributes } from 'react'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

const TONE_CLASSES: Record<BadgeTone, string> = {
    neutral: 'bg-surface-muted text-content-muted ring-border',
    accent: 'bg-accent-soft text-accent ring-accent/25',
    success: 'bg-success-soft text-success ring-success/25',
    warning: 'bg-warning-soft text-warning ring-warning/25',
    danger: 'bg-danger-soft text-danger ring-danger/25',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    tone?: BadgeTone
}

export function Badge({ tone = 'neutral', className, ...props }: BadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                TONE_CLASSES[tone],
                className
            )}
            {...props}
        />
    )
}
