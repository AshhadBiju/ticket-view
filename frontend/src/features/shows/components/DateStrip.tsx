'use client'

import { cn } from '@/lib/cn'
import { describeDateKey } from '@/lib/format'
import { motion } from 'motion/react'

interface DateStripProps {
    dateKeys: string[]
    selected: string
    todayKey: string
    onSelect: (dateKey: string) => void
}

/** Horizontal, scrollable list of dates (like BookMyShow's date picker). */
export function DateStrip({ dateKeys, selected, todayKey, onSelect }: DateStripProps) {
    return (
        <div
            role="tablist"
            aria-label="Show date"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        >
            {dateKeys.map((dateKey) => {
                const isSelected = dateKey === selected
                const { weekday, day, month } = describeDateKey(dateKey, todayKey)

                return (
                    <button
                        key={dateKey}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-label={`${weekday} ${day} ${month}`}
                        onClick={() => onSelect(dateKey)}
                        className={cn(
                            'relative flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2 transition-colors',
                            isSelected
                                ? 'border-transparent text-accent-foreground'
                                : 'border-border bg-surface text-content hover:border-border-strong'
                        )}
                    >
                        {isSelected && (
                            <motion.span
                                layoutId="date-strip-active"
                                className="absolute inset-0 rounded-2xl bg-accent"
                                transition={{
                                    type: 'spring',
                                    stiffness: 500,
                                    damping: 40,
                                }}
                            />
                        )}
                        <span className="relative text-[11px] font-medium tracking-wide uppercase opacity-80">
                            {weekday}
                        </span>
                        <span className="relative text-xl leading-tight font-semibold tabular-nums">
                            {day}
                        </span>
                        <span className="relative text-[11px] opacity-70">{month}</span>
                    </button>
                )
            })}
        </div>
    )
}
