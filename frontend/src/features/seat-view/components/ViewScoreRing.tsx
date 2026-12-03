'use client'

import { cn } from '@/lib/cn'
import { motion } from 'motion/react'

const RADIUS = 26
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function scoreColorClass(score: number) {
    if (score >= 80) return 'text-success'
    if (score >= 55) return 'text-warning'
    return 'text-danger'
}

/** Circular 0-100 gauge for the seat's view score. */
export function ViewScoreRing({ score }: { score: number }) {
    return (
        <div
            className="relative grid size-16 shrink-0 place-items-center"
            role="img"
            aria-label={`View score ${score} out of 100`}
        >
            <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
                <circle
                    cx="32"
                    cy="32"
                    r={RADIUS}
                    fill="none"
                    strokeWidth="5"
                    className="stroke-surface-muted"
                />
                <motion.circle
                    cx="32"
                    cy="32"
                    r={RADIUS}
                    fill="none"
                    strokeWidth="5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    className={cn('transition-colors', scoreColorClass(score))}
                    strokeDasharray={CIRCUMFERENCE}
                    initial={false}
                    animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - score / 100) }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                />
            </svg>
            <span className="relative text-lg leading-none font-semibold text-content tabular-nums">
                {score}
                <span className="block text-center text-[9px] font-medium text-content-subtle">
                    /100
                </span>
            </span>
        </div>
    )
}
