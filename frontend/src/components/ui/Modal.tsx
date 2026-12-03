'use client'

import { CloseIcon } from '@/components/icons'
import { IconButton } from '@/components/ui/IconButton'
import { useIsClient } from '@/hooks/useIsClient'
import { cn } from '@/lib/cn'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface ModalProps {
    isOpen: boolean
    onClose: () => void
    title: string
    description?: ReactNode
    children?: ReactNode
    /** Buttons row at the bottom. */
    footer?: ReactNode
    size?: 'sm' | 'md' | 'lg'
    /** Set false while an action is running so the dialog cannot be dismissed. */
    isDismissible?: boolean
}

const SIZE_CLASSES = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-2xl',
}

const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Accessible dialog. A bottom sheet on phones, centred on larger screens.
 * Closes on Escape and backdrop click, keeps Tab focus inside, and
 * returns focus to the element that opened it.
 */
export function Modal({
    isOpen,
    onClose,
    title,
    description,
    children,
    footer,
    size = 'md',
    isDismissible = true,
}: ModalProps) {
    const isClient = useIsClient()
    const panelRef = useRef<HTMLDivElement>(null)
    const titleId = useId()
    const descriptionId = useId()

    // Always calls the latest onClose without re-running the effect below.
    const requestClose = useEffectEvent(() => {
        if (isDismissible) onClose()
    })

    // Escape to close, Tab trapped inside the dialog. Runs once per open.
    useEffect(() => {
        if (!isOpen) return

        const previouslyFocused = document.activeElement as HTMLElement | null
        const panel = panelRef.current
        const firstFocusable = panel?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
        ;(firstFocusable ?? panel)?.focus()

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                requestClose()
                return
            }
            if (event.key !== 'Tab' || !panel) return

            const focusable = Array.from(
                panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
            )
            if (focusable.length === 0) return
            const first = focusable[0]
            const last = focusable[focusable.length - 1]

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault()
                last.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault()
                first.focus()
            }
        }

        const originalOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.body.style.overflow = originalOverflow
            document.removeEventListener('keydown', handleKeyDown)
            previouslyFocused?.focus()
        }
    }, [isOpen])

    if (!isClient) return null

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
                    <motion.div
                        className="absolute inset-0 bg-overlay backdrop-blur-[2px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={isDismissible ? onClose : undefined}
                    />

                    <motion.div
                        ref={panelRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        aria-describedby={description ? descriptionId : undefined}
                        tabIndex={-1}
                        className={cn(
                            'relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-surface-raised shadow-pop outline-none sm:rounded-3xl',
                            SIZE_CLASSES[size]
                        )}
                        initial={{ opacity: 0, y: 32, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 24, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    >
                        <header className="flex items-start justify-between gap-4 px-6 pt-6">
                            <div>
                                <h2
                                    id={titleId}
                                    className="text-lg font-semibold text-content"
                                >
                                    {title}
                                </h2>
                                {description && (
                                    <p
                                        id={descriptionId}
                                        className="mt-1 text-sm text-content-muted"
                                    >
                                        {description}
                                    </p>
                                )}
                            </div>
                            {isDismissible && (
                                <IconButton
                                    label="Close"
                                    size="sm"
                                    icon={<CloseIcon size={18} />}
                                    onClick={onClose}
                                    className="-mt-1 -mr-2"
                                />
                            )}
                        </header>

                        {children && (
                            <div className="overflow-y-auto px-6 pt-4 pb-2">
                                {children}
                            </div>
                        )}

                        {footer && (
                            <footer className="flex flex-col-reverse gap-2 px-6 pt-4 pb-6 sm:flex-row sm:justify-end">
                                {footer}
                            </footer>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    )
}
