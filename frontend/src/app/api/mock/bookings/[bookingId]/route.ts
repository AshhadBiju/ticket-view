import { respond } from '@/mock-server/http'
import { getBooking } from '@/mock-server/services/bookings'
import { connection } from 'next/server'

/** GET /bookings/:bookingId */
export async function GET(
    _request: Request,
    { params }: RouteContext<'/api/mock/bookings/[bookingId]'>
) {
    await connection()
    const { bookingId } = await params
    return respond(() => getBooking(bookingId, new Date()))
}
