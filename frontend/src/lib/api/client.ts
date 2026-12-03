import { ApiError } from '@/lib/api/api-error'
import type { ApiErrorBody } from '@/types/api-error'

/**
 * Where the API lives. Defaults to the built-in mock API (Next.js route handlers),
 * so the UI works before the real backend exists.
 * Real backend: NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/mock'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

interface RequestOptions {
    method?: HttpMethod
    body?: unknown
    query?: Record<string, string | number | undefined>
    headers?: Record<string, string>
    signal?: AbortSignal
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
    const params = new URLSearchParams()
    Object.entries(query ?? {}).forEach(([key, value]) => {
        if (value !== undefined && value !== '') params.append(key, String(value))
    })
    const queryString = params.toString()
    return `${API_BASE_URL}${path}${queryString ? `?${queryString}` : ''}`
}

async function toApiError(response: Response): Promise<ApiError> {
    try {
        const body = (await response.json()) as ApiErrorBody
        const { code, message, details } = body.error
        return new ApiError(response.status, code, message, details)
    } catch {
        return new ApiError(
            response.status,
            'UNKNOWN',
            `Request failed with status ${response.status}.`
        )
    }
}

/**
 * The single function every API call goes through.
 * Returns parsed JSON on success and throws `ApiError` on any failure.
 */
export async function apiRequest<TResponse>(
    path: string,
    { method = 'GET', body, query, headers, signal }: RequestOptions = {}
): Promise<TResponse> {
    let response: Response

    try {
        response = await fetch(buildUrl(path, query), {
            method,
            signal,
            cache: 'no-store',
            headers: {
                Accept: 'application/json',
                ...(body !== undefined && { 'Content-Type': 'application/json' }),
                ...headers,
            },
            body: body !== undefined ? JSON.stringify(body) : undefined,
        })
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error
        throw new ApiError(
            0,
            'NETWORK_ERROR',
            'Could not reach the server. Check your connection and try again.'
        )
    }

    if (!response.ok) throw await toApiError(response)

    if (response.status === 204) return undefined as TResponse
    return (await response.json()) as TResponse
}
