import { getScreenFormat } from '@/features/screen/screen-formats'
import { cn } from '@/lib/cn'
import type { ScreenFormat } from '@/types/theatre'

interface ScreenFormatBadgeProps {
    format: ScreenFormat
    size?: 'sm' | 'md'
    className?: string
}

/** "IMAX", "EPIQ", "ScreenX"... in the format's own colour. */
export function ScreenFormatBadge({
    format,
    size = 'sm',
    className,
}: ScreenFormatBadgeProps) {
    const info = getScreenFormat(format)
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md font-semibold tracking-wide whitespace-nowrap uppercase ring-1 ring-inset',
                size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs',
                info.badgeClassName,
                className
            )}
        >
            {info.label}
        </span>
    )
}
