import { cn } from '@/lib/cn'
import type { SVGProps } from 'react'

export interface IconProps extends SVGProps<SVGSVGElement> {
    /** Width and height in pixels. */
    size?: number
    /** Give a title only when the icon carries meaning on its own (no text next to it). */
    title?: string
}

/**
 * Shared wrapper for every icon: 24x24 grid, uses the current text colour,
 * hidden from screen readers unless it has a title.
 *
 * To use a real icon: open its file (e.g. SeatIcon.tsx) and replace the shapes
 * inside <IconBase> with the paths from your SVG. For filled icons, pass
 * fill="currentColor" stroke="none" on those paths.
 */
export function IconBase({ size = 20, title, className, children, ...props }: IconProps) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            role={title ? 'img' : undefined}
            aria-hidden={title ? undefined : true}
            className={cn('shrink-0', className)}
            {...props}
        >
            {title && <title>{title}</title>}
            {children}
        </svg>
    )
}
