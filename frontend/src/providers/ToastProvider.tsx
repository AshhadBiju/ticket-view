'use client'

import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from '@/components/icons'
import { cn } from '@/lib/cn'
import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

interface Toast {
    id: number
    tone: ToastTone
    title: string
    description?: string
}

interface ToastInput {
    title: string
    description?: string
    /** Milliseconds before it disappears. */
    duration?: number
}

interface ToastContextValue {
    success: (toast: ToastInput) => void
    error: (toast: ToastInput) => void
    info: (toast: ToastInput) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const DEFAULT_DURATION_MS = 4500

const TONE_STYLES: Record<ToastTone, { icon: React.ReactNode; className: string }> = {
    success: { icon: <CheckIcon size={16} />, className: 'bg-success-soft text-success' },
    error: { icon: <AlertIcon size={16} />, className: 'bg-danger-soft text-danger' },
    info: {
        icon: <InfoIcon size={16} />,
        className: 'bg-surface-muted text-content-muted',
    },
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([])
    const nextId = useRef(0)

    const dismiss = useCallback((id: number) => {
        setToasts((current) => current.filter((toast) => toast.id !== id))
    }, [])

    const show = useCallback(
        (
            tone: ToastTone,
            { title, description, duration = DEFAULT_DURATION_MS }: ToastInput
        ) => {
            const id = nextId.current++
            // Keep at most 3 on screen.
            setToasts((current) => [
                ...current.slice(-2),
                { id, tone, title, description },
            ])
            window.setTimeout(() => dismiss(id), duration)
        },
        [dismiss]
    )

    const value = useMemo<ToastContextValue>(
        () => ({
            success: (toast) => show('success', toast),
            error: (toast) => show('error', toast),
            info: (toast) => show('info', toast),
        }),
        [show]
    )

    return (
        <ToastContext.Provider value={value}>
            {children}

            <div
                aria-live="polite"
                className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
            >
                <AnimatePresence initial={false}>
                    {toasts.map((toast) => (
                        <motion.div
                            key={toast.id}
                            layout
                            initial={{ opacity: 0, y: 16, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{
                                opacity: 0,
                                scale: 0.96,
                                transition: { duration: 0.15 },
                            }}
                            role={toast.tone === 'error' ? 'alert' : 'status'}
                            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-border bg-surface-raised p-3.5 shadow-pop"
                        >
                            <span
                                className={cn(
                                    'grid size-7 shrink-0 place-items-center rounded-full',
                                    TONE_STYLES[toast.tone].className
                                )}
                            >
                                {TONE_STYLES[toast.tone].icon}
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                                <p className="text-sm font-medium text-content">
                                    {toast.title}
                                </p>
                                {toast.description && (
                                    <p className="mt-0.5 text-sm text-content-muted">
                                        {toast.description}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                aria-label="Dismiss notification"
                                onClick={() => dismiss(toast.id)}
                                className="rounded-md p-1 text-content-subtle hover:text-content"
                            >
                                <CloseIcon size={14} />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    )
}

export function useToast(): ToastContextValue {
    const context = useContext(ToastContext)
    if (!context) throw new Error('useToast must be used inside <ToastProvider>')
    return context
}
