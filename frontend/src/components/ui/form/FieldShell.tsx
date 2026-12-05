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
