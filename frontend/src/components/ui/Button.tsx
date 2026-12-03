import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    primary: 'bg-accent text-accent-foreground hover:bg-accent-hover shadow-sm',
    secondary: 'bg-surface-muted text-content hover:bg-border',
    outline: 'border border-border-strong bg-surface text-content hover:bg-surface-muted',
    ghost: 'text-content-muted hover:bg-surface-muted hover:text-content',
    danger: 'bg-danger text-white hover:opacity-90 shadow-sm',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
    sm: 'h-8 gap-1.5 rounded-lg px-3 text-sm',
    md: 'h-10 gap-2 rounded-xl px-4 text-sm',
    lg: 'h-12 gap-2 rounded-xl px-6 text-base',
}

interface ButtonStyleOptions {
    variant?: ButtonVariant
    size?: ButtonSize
    fullWidth?: boolean
    className?: string
}

/** Shared by <Button> and <ButtonLink> so links can look exactly like buttons. */
export function buttonClassName({
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    className,
}: ButtonStyleOptions = {}) {
    return cn(
        'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-colors duration-150',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className
    )
}

export interface ButtonProps
    extends
        ButtonHTMLAttributes<HTMLButtonElement>,
        Omit<ButtonStyleOptions, 'className'> {
    /** Shows a spinner and blocks clicks while an action runs. */
    isLoading?: boolean
    leftIcon?: ReactNode
    rightIcon?: ReactNode
    ref?: React.Ref<HTMLButtonElement>
}

export function Button({
    variant,
    size,
    fullWidth,
    isLoading = false,
    leftIcon,
    rightIcon,
    className,
    disabled,
    type = 'button',
    children,
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || isLoading}
            aria-busy={isLoading || undefined}
            className={buttonClassName({ variant, size, fullWidth, className })}
            {...props}
        >
            {isLoading ? <Spinner label="Please wait" /> : leftIcon}
            {children}
            {!isLoading && rightIcon}
        </button>
    )
}
