import { cn } from '@/lib/cn'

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
