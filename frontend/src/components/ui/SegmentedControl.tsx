'use client'

import { cn } from '@/lib/cn'
import { motion } from 'motion/react'
import { useId, type ReactNode } from 'react'

export interface SegmentOption<TValue extends string> {
    value: TValue
    label: string
    icon?: ReactNode
}

interface SegmentedControlProps<TValue extends string> {
    options: SegmentOption<TValue>[]
    value: TValue
    onChange: (value: TValue) => void
    /** Describes the group for screen readers. */
    label: string
    size?: 'sm' | 'md'
    /** Show only icons (labels stay available to screen readers). */
    iconOnly?: boolean
    className?: string
}

/** A pill-shaped toggle between a few options, with a sliding highlight. */
export function SegmentedControl<TValue extends string>({
    options,
    value,
    onChange,
    label,
    size = 'md',
    iconOnly = false,
    className,
}: SegmentedControlProps<TValue>) {
    // Unique per instance so two controls on one page animate independently.
    const highlightId = useId()

    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn(
                'inline-flex items-center gap-0.5 rounded-full border border-border bg-surface-muted p-0.5',
                className
            )}
        >
            {options.map((option) => {
                const isActive = option.value === value
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        aria-label={iconOnly ? option.label : undefined}
                        title={iconOnly ? option.label : undefined}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'relative inline-flex items-center gap-1.5 rounded-full font-medium transition-colors',
                            size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3.5 text-sm',
                            isActive
                                ? 'text-content'
                                : 'text-content-muted hover:text-content'
                        )}
                    >
                        {isActive && (
                            <motion.span
                                layoutId={highlightId}
                                className="absolute inset-0 rounded-full bg-surface-raised shadow-sm"
                                transition={{
                                    type: 'spring',
                                    stiffness: 500,
                                    damping: 38,
                                }}
                            />
                        )}
                        <span className="relative flex items-center gap-1.5">
                            {option.icon}
                            {!iconOnly && option.label}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}
