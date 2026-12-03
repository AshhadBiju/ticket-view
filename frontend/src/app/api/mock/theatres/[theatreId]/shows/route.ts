import { respond } from '@/mock-server/http'
import { listTheatreShows } from '@/mock-server/services/theatres'
import { connection } from 'next/server'

/** GET /theatres/:theatreId/shows */
export async function GET(
    _request: Request,
    { params }: RouteContext<'/api/mock/theatres/[theatreId]/shows'>
) {
    await connection()
    const { theatreId } = await params
    return respond(() => listTheatreShows(theatreId, new Date()))
}
