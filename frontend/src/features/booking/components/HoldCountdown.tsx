import { ClockIcon } from '@/components/icons'
import { cn } from '@/lib/cn'
import { motion } from 'motion/react'

interface HoldCountdownProps {
    remainingMs: number
    totalMs: number
}

const WARNING_THRESHOLD_MS = 60_000

function formatRemaining(ms: number) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/** "Seats held for 4:32" with a shrinking bar; turns red in the last minute. */
export function HoldCountdown({ remainingMs, totalMs }: HoldCountdownProps) {
    const isWarning = remainingMs <= WARNING_THRESHOLD_MS
    const progress = Math.max(0, Math.min(1, remainingMs / totalMs))

    return (
        <div
            className={cn(
                'overflow-hidden rounded-2xl border',
                isWarning ? 'border-danger/40 bg-danger-soft' : 'border-border bg-surface'
            )}
        >
            <div className="flex items-center justify-between gap-3 px-4 py-3">
                <p
                    className={cn(
                        'flex items-center gap-2 text-sm',
                        isWarning ? 'text-danger' : 'text-content-muted'
                    )}
                >
                    <ClockIcon size={16} />
                    {isWarning
                        ? 'Hurry, your seats are about to be released'
                        : 'Your seats are held for'}
                </p>
                <span
                    role="timer"
                    aria-live="off"
                    className={cn(
                        'font-mono text-lg font-semibold tabular-nums',
                        isWarning ? 'text-danger' : 'text-content'
                    )}
                >
                    {formatRemaining(remainingMs)}
                </span>
            </div>
            <div className="h-1 bg-border/60">
                <motion.div
                    className={cn('h-full', isWarning ? 'bg-danger' : 'bg-accent')}
                    initial={false}
                    animate={{ width: `${progress * 100}%` }}
                    transition={{ ease: 'linear', duration: 1 }}
                />
            </div>
        </div>
    )
}
