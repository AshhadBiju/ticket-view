import { MockApiError } from '@/mock-server/errors'
import type { ApiErrorBody } from '@/types/api-error'

export function errorResponse(error: MockApiError): Response {
    const body: ApiErrorBody = {
        error: { code: error.code, message: error.message, details: error.details },
    }
    return Response.json(body, { status: error.status })
}

/**
 * Runs a route's logic and converts the result into a JSON response.
 * Known errors keep their status code; anything unexpected becomes a 500.
 * A handler that returns `undefined` produces an empty 204 response.
 */
export function respond(handler: () => unknown, successStatus = 200): Response {
    try {
        const result = handler()
        if (result === undefined) return new Response(null, { status: 204 })
        return Response.json(result, { status: successStatus })
    } catch (error) {
        if (error instanceof MockApiError) return errorResponse(error)
        console.error('[mock-api] Unexpected error', error)
        return errorResponse(
            new MockApiError(500, 'UNKNOWN', 'Something went wrong on our side.')
        )
    }
}

/** Parses the JSON body. Empty bodies become `{}`; malformed JSON is a clear 400. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
    const text = await request.text()
    if (!text) return {}
    try {
        return JSON.parse(text) as Record<string, unknown>
    } catch {
        throw new MockApiError(
            400,
            'VALIDATION_ERROR',
            'Request body must be valid JSON.'
        )
    }
}
