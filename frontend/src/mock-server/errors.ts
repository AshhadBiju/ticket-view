import type { ApiErrorBody, ApiErrorCode } from '@/types/api-error'

/** Throw this from a service; the route wrapper turns it into a JSON error response. */
export class MockApiError extends Error {
    constructor(
        readonly status: number,
        readonly code: ApiErrorCode,
        message: string,
        readonly details?: ApiErrorBody['error']['details']
    ) {
        super(message)
    }
}

export const notFound = (message: string) => new MockApiError(404, 'NOT_FOUND', message)

export const validationError = (message: string, fields?: Record<string, string>) =>
    new MockApiError(422, 'VALIDATION_ERROR', message, fields ? { fields } : undefined)
