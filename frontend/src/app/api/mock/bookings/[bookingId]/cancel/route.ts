import { readJson, respond } from '@/mock-server/http'
import { cancelBooking } from '@/mock-server/services/bookings'
import type { CancelBookingRequest } from '@/types/booking'

/** POST /bookings/:bookingId/cancel - body: { phone } */
export async function POST(
    request: Request,
    { params }: RouteContext<'/api/mock/bookings/[bookingId]/cancel'>
) {
    const { bookingId } = await params
    return respond(async () => {
        const body = await readJson<CancelBookingRequest>(request)
        return cancelBooking(bookingId, body.phone, new Date())
    })
}
