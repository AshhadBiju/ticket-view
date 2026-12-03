import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Joins class names and resolves Tailwind conflicts, so the last class wins.
 * cn('px-2 text-sm', isActive && 'bg-accent', 'px-4') -> 'text-sm bg-accent px-4'
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}
