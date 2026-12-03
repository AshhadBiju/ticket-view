import { MockApiError } from '@/mock-server/errors'
import type { ApiErrorBody } from '@/types/api-error'

function errorResponse(error: MockApiError) {
    const body: ApiErrorBody = {
        error: { code: error.code, message: error.message, details: error.details },
    }
    return Response.json(body, { status: error.status })
}

/**
 * Runs a route's logic and converts the result into a JSON response.
 * Known errors keep their status code; anything unexpected becomes a 500.
 */
export async function respond<T>(handler: () => T | Promise<T>, successStatus = 200) {
    try {
        const result = await handler()
        return Response.json(result, { status: successStatus })
    } catch (error) {
        if (error instanceof MockApiError) return errorResponse(error)
        console.error('[mock-api] Unexpected error', error)
        return errorResponse(
            new MockApiError(500, 'UNKNOWN', 'Something went wrong on our side.')
        )
    }
}

/** Parses the JSON body, rejecting malformed JSON with a clear 400. */
export async function readJson<T>(request: Request): Promise<Partial<T>> {
    try {
        return (await request.json()) as Partial<T>
    } catch {
        throw new MockApiError(
            400,
            'VALIDATION_ERROR',
            'Request body must be valid JSON.'
        )
    }
}
