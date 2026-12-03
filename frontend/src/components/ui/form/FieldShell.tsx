import { AlertIcon } from '@/components/icons'
import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

export interface FieldShellProps {
    id: string
    label?: string
    hint?: string
    error?: string
    required?: boolean
    className?: string
    children: ReactNode
}

/** Label, hint and error message around any input. Used by TextField and SelectField. */
export function FieldShell({
    id,
    label,
    hint,
    error,
    required,
    className,
    children,
}: FieldShellProps) {
    return (
        <div className={cn('flex flex-col gap-1.5', className)}>
            {label && (
                <label htmlFor={id} className="text-sm font-medium text-content">
                    {label}
                    {required && (
                        <span className="ml-0.5 text-accent" aria-hidden>
                            *
                        </span>
                    )}
                </label>
            )}

            {children}

            {error ? (
                <p
                    id={`${id}-error`}
                    role="alert"
                    className="flex items-center gap-1.5 text-xs text-danger"
                >
                    <AlertIcon size={14} />
                    {error}
                </p>
            ) : (
                hint && (
                    <p id={`${id}-hint`} className="text-xs text-content-subtle">
                        {hint}
                    </p>
                )
            )}
        </div>
    )
}

/** Shared look for text inputs and selects. */
export function inputClassName(hasError: boolean, className?: string) {
    return cn(
        'h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-content transition-colors',
        'placeholder:text-content-subtle',
        'focus:border-accent focus:ring-4 focus:ring-accent/20 focus:outline-none',
        'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-content-subtle',
        hasError ? 'border-danger' : 'border-border-strong',
        className
    )
}

/** aria-describedby value that points at the visible error or hint. */
export function describedBy(id: string, error?: string, hint?: string) {
    if (error) return `${id}-error`
    if (hint) return `${id}-hint`
    return undefined
}
