import { ApiError } from '@/lib/api/api-error'
import type { ApiErrorBody } from '@/types/api-error'

/**
 * Where the API lives: the Go backend, at VITE_API_BASE_URL or http://localhost:8080/api.
 * Set VITE_USE_MOCK_API=true to use the built-in mock API instead, which runs in the
 * browser and needs no backend (handy for UI work and demos).
 */
export const isUsingMockApi = import.meta.env.VITE_USE_MOCK_API === 'true'

const DEFAULT_API_BASE_URL = 'http://localhost:8080/api'

/** Must match MOCK_API_BASE_URL in src/mock-server/router.ts. */
const MOCK_API_BASE_URL = '/api/mock'

const API_BASE_URL = isUsingMockApi
    ? MOCK_API_BASE_URL
    : (import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL).replace(
          /\/+$/,
          ''
      )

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

/** Sends the request over the network, or to the in-browser mock API. */
async function send(url: string, init: RequestInit): Promise<Response> {
    if (!isUsingMockApi) return fetch(url, init)

    // Loaded on first use, so the mock is not downloaded when the real backend is used.
    const { handleMockRequest } = await import('@/mock-server/router')
    return handleMockRequest(new Request(new URL(url, window.location.origin), init))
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
        response = await send(buildUrl(path, query), {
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
