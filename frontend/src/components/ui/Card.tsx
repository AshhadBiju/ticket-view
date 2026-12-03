import { cn } from '@/lib/cn'
import type { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    /** Adds a hover lift; use when the whole card is clickable. */
    interactive?: boolean
}

export function Card({ interactive = false, className, ...props }: CardProps) {
    return (
        <div
            className={cn(
                'rounded-2xl border border-border bg-surface shadow-card',
                interactive &&
                    'transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-border-strong',
                className
            )}
            {...props}
        />
    )
}
