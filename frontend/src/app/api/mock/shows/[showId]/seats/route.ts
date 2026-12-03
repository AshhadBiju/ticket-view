import { respond } from '@/mock-server/http'
import { getShowSeatMap } from '@/mock-server/services/shows'
import { connection } from 'next/server'

/** GET /shows/:showId/seats - show, theatre layout and live status of every seat. */
export async function GET(
    _request: Request,
    { params }: RouteContext<'/api/mock/shows/[showId]/seats'>
) {
    await connection()
    const { showId } = await params
    return respond(() => getShowSeatMap(showId, new Date()))
}
