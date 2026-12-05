import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastInput {
    title: string
    description?: string
    /** Milliseconds before it disappears. */
    duration?: number
}

export interface ToastContextValue {
    success: (toast: ToastInput) => void
    error: (toast: ToastInput) => void
    info: (toast: ToastInput) => void
}

/** Filled in by <ToastProvider>. Read it with useToast(). */
export const ToastContext = createContext<ToastContextValue | null>(null)

/** toast.success({ title: 'Booked' }), toast.error({ title, description }) ... */
export function useToast(): ToastContextValue {
    const context = useContext(ToastContext)
    if (!context) throw new Error('useToast must be used inside <ToastProvider>')
    return context
}
