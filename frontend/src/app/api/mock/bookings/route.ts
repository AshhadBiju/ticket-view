import { readJson, respond } from '@/mock-server/http'
import { createBooking, listBookingsByPhone } from '@/mock-server/services/bookings'
import type { CreateBookingRequest } from '@/types/booking'

/** GET /bookings?phone=9876543210 */
export async function GET(request: Request) {
    const phone = new URL(request.url).searchParams.get('phone')
    return respond(() => listBookingsByPhone(phone, new Date()))
}

/** POST /bookings - confirm a hold. Send an Idempotency-Key header to make retries safe. */
export async function POST(request: Request) {
    return respond(async () => {
        const body = await readJson<CreateBookingRequest>(request)
        return createBooking(body, request.headers.get('Idempotency-Key'), new Date())
    }, 201)
}
