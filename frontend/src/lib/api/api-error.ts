import type { ApiErrorBody, ApiErrorCode } from '@/types/api-error'

/** Thrown by `apiRequest` for every failed request, so callers can switch on `code`. */
export class ApiError extends Error {
    readonly status: number
    readonly code: ApiErrorCode
    readonly details: ApiErrorBody['error']['details']

    constructor(
        status: number,
        code: ApiErrorCode,
        message: string,
        details?: ApiErrorBody['error']['details']
    ) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.code = code
        this.details = details
    }
}

export function isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError
}

/** Friendly message for any thrown value, for toasts and error states. */
export function getErrorMessage(error: unknown): string {
    if (isApiError(error)) return error.message
    if (error instanceof Error) return error.message
    return 'Something went wrong. Please try again.'
}
