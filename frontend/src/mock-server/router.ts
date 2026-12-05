import { MockApiError, notFound } from '@/mock-server/errors'
import { errorResponse, readJson, respond } from '@/mock-server/http'
import { createShow, listAdminShows } from '@/mock-server/services/admin'
import {
    cancelBooking,
    createBooking,
    getBooking,
    listBookingsByPhone,
} from '@/mock-server/services/bookings'
import { createHold, getHold, releaseHold } from '@/mock-server/services/holds'
import { getShowSeatMap } from '@/mock-server/services/shows'
import {
    getTheatre,
    listTheatres,
    listTheatreShows,
} from '@/mock-server/services/theatres'
import { loadDb, saveDb } from '@/mock-server/store'
import type { CreateBookingRequest } from '@/types/booking'
import type { CreateShowRequest } from '@/types/show'

/** Requests to this path prefix are answered by the mock instead of the network. */
export const MOCK_API_BASE_URL = '/api/mock'

/** Fake network delay, so loading states are visible like with a real server. */
const LATENCY_MS = { min: 120, max: 320 }

type HttpMethod = 'GET' | 'POST' | 'DELETE'

interface RouteContext {
    params: Record<string, string>
    query: URLSearchParams
    headers: Headers
    body: Record<string, unknown>
    now: Date
}

interface Route {
    method: HttpMethod
    /** Path after MOCK_API_BASE_URL. `:name` segments become params. */
    path: string
    /** Status code on success (a handler returning nothing always gives 204). */
    status?: number
    handler: (context: RouteContext) => unknown
}

/*
 * The API contract, one line per endpoint. The real backend implements the same
 * routes (see frontend/README.md); the logic for each lives in services/.
 */
const ROUTES: Route[] = [
    { method: 'GET', path: '/theatres', handler: () => listTheatres() },
    {
        method: 'GET',
        path: '/theatres/:theatreId',
        handler: ({ params }) => getTheatre(params.theatreId),
    },
    {
        method: 'GET',
        path: '/theatres/:theatreId/shows',
        handler: ({ params, now }) => listTheatreShows(params.theatreId, now),
    },
    {
        method: 'GET',
        path: '/shows/:showId/seats',
        handler: ({ params, now }) => getShowSeatMap(params.showId, now),
    },
    {
        method: 'POST',
        path: '/shows/:showId/holds',
        status: 201,
        handler: ({ params, body, now }) => createHold(params.showId, body.seatIds, now),
    },
    {
        method: 'GET',
        path: '/holds/:holdId',
        handler: ({ params, now }) => getHold(params.holdId, now),
    },
    {
        method: 'DELETE',
        path: '/holds/:holdId',
        handler: ({ params }) => releaseHold(params.holdId),
    },
    {
        method: 'GET',
        path: '/bookings',
        handler: ({ query, now }) => listBookingsByPhone(query.get('phone'), now),
    },
    {
        method: 'POST',
        path: '/bookings',
        status: 201,
        handler: ({ body, headers, now }) =>
            createBooking(
                body as Partial<CreateBookingRequest>,
                headers.get('Idempotency-Key'),
                now
            ),
    },
    {
        method: 'GET',
        path: '/bookings/:bookingId',
        handler: ({ params, now }) => getBooking(params.bookingId, now),
    },
    {
        method: 'POST',
        path: '/bookings/:bookingId/cancel',
        handler: ({ params, body, now }) =>
            cancelBooking(params.bookingId, body.phone, now),
    },
    {
        method: 'GET',
        path: '/admin/shows',
        handler: ({ query, now }) => listAdminShows(query.get('theatreId'), now),
    },
    {
        method: 'POST',
        path: '/admin/shows',
        status: 201,
        handler: ({ body, now }) => createShow(body as Partial<CreateShowRequest>, now),
    },
]

/** Matches "/shows/abc/seats" against "/shows/:showId/seats" -> { showId: "abc" }. */
function matchPath(pattern: string, path: string): Record<string, string> | null {
    const patternParts = pattern.split('/').filter(Boolean)
    const pathParts = path.split('/').filter(Boolean)
    if (patternParts.length !== pathParts.length) return null

    const params: Record<string, string> = {}
    for (const [index, part] of patternParts.entries()) {
        const value = decodeURIComponent(pathParts[index])
        if (part.startsWith(':')) params[part.slice(1)] = value
        else if (part !== value) return null
    }
    return params
}

function findRoute(method: string, path: string) {
    for (const route of ROUTES) {
        const params = matchPath(route.path, path)
        if (params && route.method === method) return { route, params }
    }
    return null
}

/*
 * Every tab shares one saved database. The Web Locks API lets only one tab read,
 * change and save it at a time, so two tabs racing for the same seat behave like
 * two users hitting a real server: one gets the seat, the other a conflict.
 */
function withDatabaseLock<T>(task: () => T): Promise<T> {
    if (!('locks' in navigator)) return Promise.resolve(task())
    return navigator.locks.request('reelseat:mock-db', task)
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Handles one API request entirely in the browser and returns a real `Response`,
 * so the API client cannot tell it apart from a server.
 */
export async function handleMockRequest(request: Request): Promise<Response> {
    await wait(LATENCY_MS.min + Math.random() * (LATENCY_MS.max - LATENCY_MS.min))

    const url = new URL(request.url)
    const path = url.pathname.slice(MOCK_API_BASE_URL.length)
    const match = findRoute(request.method, path)

    if (!match) {
        return errorResponse(notFound(`No mock endpoint for ${request.method} ${path}.`))
    }

    let body: Record<string, unknown>
    try {
        body = await readJson(request)
    } catch (error) {
        if (error instanceof MockApiError) return errorResponse(error)
        throw error
    }

    const { route, params } = match
    return withDatabaseLock(() => {
        // Re-read first: another tab may have booked seats since this tab last looked.
        loadDb()
        const response = respond(
            () =>
                route.handler({
                    params,
                    query: url.searchParams,
                    headers: request.headers,
                    body,
                    now: new Date(),
                }),
            route.status
        )
        saveDb()
        return response
    })
}
