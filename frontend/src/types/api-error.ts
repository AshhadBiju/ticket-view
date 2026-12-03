/**
 * Machine readable error codes returned by the API.
 * The UI decides what to show based on these, never on the message text.
 */
export type ApiErrorCode =
    | 'VALIDATION_ERROR'
    | 'NOT_FOUND'
    | 'SEATS_UNAVAILABLE'
    | 'TOO_MANY_SEATS'
    | 'SHOW_STARTED'
    | 'HOLD_EXPIRED'
    | 'ALREADY_CANCELLED'
    | 'CANCELLATION_CLOSED'
    | 'PHONE_MISMATCH'
    | 'SHOW_OVERLAP'
    | 'NETWORK_ERROR'
    | 'UNKNOWN'

/** Shape of every error response body: `{ "error": { ... } }`. */
export interface ApiErrorBody {
    error: {
        code: ApiErrorCode
        message: string
        /** e.g. `{ seatIds: ["A1"] }` for SEATS_UNAVAILABLE, or field errors. */
        details?: {
            seatIds?: string[]
            fields?: Record<string, string>
        }
    }
}
