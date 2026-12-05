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

// Created once, outside React, so the cache survives re-renders.
const queryClient = makeQueryClient()

export function QueryProvider({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
