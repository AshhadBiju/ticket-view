import { cn } from '@/lib/cn'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface IconButtonProps extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'children'
> {
    /** Required: icon-only buttons have no visible text, so screen readers need this. */
    label: string
    icon: ReactNode
    size?: 'sm' | 'md'
}

const SIZE_CLASSES = {
    sm: 'size-8 rounded-lg',
    md: 'size-10 rounded-xl',
}

export function IconButton({
    label,
    icon,
    size = 'md',
    className,
    type = 'button',
    ...props
}: IconButtonProps) {
    return (
        <button
            type={type}
            aria-label={label}
            title={label}
            className={cn(
                'inline-flex shrink-0 items-center justify-center text-content-muted transition-colors hover:bg-surface-muted hover:text-content disabled:pointer-events-none disabled:opacity-50',
                SIZE_CLASSES[size],
                className
            )}
            {...props}
        >
            {icon}
        </button>
    )
}
