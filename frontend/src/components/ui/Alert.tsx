import { AlertIcon, CheckIcon, InfoIcon } from '@/components/icons'
import { cn } from '@/lib/cn'
import type { ReactNode } from 'react'

type AlertTone = 'info' | 'warning' | 'danger' | 'success'

const TONE_STYLES: Record<AlertTone, { className: string; icon: ReactNode }> = {
    info: { className: 'bg-surface-muted text-content', icon: <InfoIcon size={18} /> },
    warning: { className: 'bg-warning-soft text-warning', icon: <AlertIcon size={18} /> },
    danger: { className: 'bg-danger-soft text-danger', icon: <AlertIcon size={18} /> },
    success: { className: 'bg-success-soft text-success', icon: <CheckIcon size={18} /> },
}

interface AlertProps {
    tone?: AlertTone
    title: string
    children?: ReactNode
    /** Usually a small button or link on the right. */
    action?: ReactNode
    className?: string
}

/** Inline message box for page-level notices (not for field errors). */
export function Alert({ tone = 'info', title, children, action, className }: AlertProps) {
    const style = TONE_STYLES[tone]
    return (
        <div
            role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
            className={cn(
                'flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center',
                style.className,
                className
            )}
        >
            <div className="flex flex-1 gap-3">
                <span className="mt-0.5 shrink-0">{style.icon}</span>
                <div className="min-w-0">
                    <p className="text-sm font-semibold">{title}</p>
                    {children && (
                        <div className="mt-0.5 text-sm opacity-90">{children}</div>
                    )}
                </div>
            </div>
            {action && <div className="shrink-0 sm:ml-auto">{action}</div>}
        </div>
    )
}
