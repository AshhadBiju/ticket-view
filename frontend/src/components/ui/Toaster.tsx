import { AlertIcon, CheckIcon, CloseIcon, InfoIcon } from '@/components/icons'
import { cn } from '@/lib/cn'
import { useTheme } from '@/providers/theme-context'
import type { CSSProperties, ReactNode } from 'react'
import { Toaster as Sonner } from 'sonner'

/*
 * Sonner reads its colours from these CSS variables. Pointing them at our design
 * tokens (src/index.css) makes toasts follow the app's light and dark theme.
 */
const THEME_VARIABLES = {
    '--normal-bg': 'var(--surface-raised)',
    '--normal-border': 'var(--border)',
    '--normal-text': 'var(--content)',
    '--normal-bg-hover': 'var(--surface-muted)',
    '--normal-border-hover': 'var(--border-strong)',
    '--border-radius': '1rem',
} as CSSProperties

function ToastIcon({ className, children }: { className: string; children: ReactNode }) {
    return (
        <span className={cn('grid size-7 place-items-center rounded-full', className)}>
            {children}
        </span>
    )
}

/**
 * Renders the toasts. Mount it once (see App.tsx), then show one from anywhere:
 *
 *   import { toast } from 'sonner'
 *   toast.success('Booking cancelled', { description: '₹425 will be refunded.' })
 */
export function Toaster() {
    const { theme } = useTheme()

    return (
        <Sonner
            theme={theme}
            // Top, just under the navbar: the bottom is taken by the seat page's "Book" bar.
            position="top-center"
            offset={{ top: 80 }}
            mobileOffset={{ top: 72 }}
            closeButton
            visibleToasts={3}
            duration={4500}
            style={THEME_VARIABLES}
            icons={{
                success: (
                    <ToastIcon className="bg-success-soft text-success">
                        <CheckIcon size={16} />
                    </ToastIcon>
                ),
                error: (
                    <ToastIcon className="bg-danger-soft text-danger">
                        <AlertIcon size={16} />
                    </ToastIcon>
                ),
                info: (
                    <ToastIcon className="bg-surface-muted text-content-muted">
                        <InfoIcon size={16} />
                    </ToastIcon>
                ),
                close: <CloseIcon size={12} />,
            }}
            toastOptions={{
                classNames: {
                    // `!` beats Sonner's built-in styles, which are more specific.
                    toast: 'gap-3! shadow-pop! font-sans!',
                    icon: 'size-7! mr-0!',
                    title: 'text-sm! font-medium!',
                    description: 'text-sm! text-content-muted!',
                },
            }}
        />
    )
}
