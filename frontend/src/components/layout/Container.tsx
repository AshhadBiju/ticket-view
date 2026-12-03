import { cn } from '@/lib/cn'
import type { HTMLAttributes } from 'react'

/** Centres page content with consistent side padding. */
export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn('mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8', className)}
            {...props}
        />
    )
}
