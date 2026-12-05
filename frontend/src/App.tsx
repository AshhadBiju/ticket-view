import { QueryProvider } from '@/providers/QueryProvider'
import { ThemeProvider } from '@/providers/ThemeProvider'
import { ToastProvider } from '@/providers/ToastProvider'
import { router } from '@/router'
import { RouterProvider } from 'react-router/dom'

/** App-wide providers, then the page for the current URL (see router.tsx). */
export function App() {
    return (
        <ThemeProvider>
            <QueryProvider>
                <ToastProvider>
                    <RouterProvider router={router} />
                </ToastProvider>
            </QueryProvider>
        </ThemeProvider>
    )
}
