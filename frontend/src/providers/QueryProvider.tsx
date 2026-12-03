'use client'

import { isApiError } from '@/lib/api/api-error'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

function makeQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 10_000,
                refetchOnWindowFocus: true,
                // Retrying a 4xx (e.g. "not found") will never succeed, so only retry
                // network problems and server errors.
                retry: (failureCount, error) => {
                    if (isApiError(error) && error.status >= 400 && error.status < 500) {
                        return false
                    }
                    return failureCount < 2
                },
            },
            mutations: { retry: false },
        },
    })
}

let browserQueryClient: QueryClient | undefined

/** A new client per server render, one shared client in the browser. */
function getQueryClient() {
    if (typeof window === 'undefined') return makeQueryClient()
    browserQueryClient ??= makeQueryClient()
    return browserQueryClient
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>
}
