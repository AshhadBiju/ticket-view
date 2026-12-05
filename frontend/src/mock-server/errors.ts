import type { ApiErrorBody, ApiErrorCode } from '@/types/api-error'

type ErrorDetails = ApiErrorBody['error']['details']

/** Throw this from a service; the router turns it into a JSON error response. */
export class MockApiError extends Error {
    readonly status: number
    readonly code: ApiErrorCode
    readonly details: ErrorDetails

    constructor(
        status: number,
        code: ApiErrorCode,
        message: string,
        details?: ErrorDetails
    ) {
        super(message)
        this.status = status
        this.code = code
        this.details = details
    }
}

export const notFound = (message: string) => new MockApiError(404, 'NOT_FOUND', message)

export const validationError = (message: string, fields?: Record<string, string>) =>
    new MockApiError(422, 'VALIDATION_ERROR', message, fields ? { fields } : undefined)
