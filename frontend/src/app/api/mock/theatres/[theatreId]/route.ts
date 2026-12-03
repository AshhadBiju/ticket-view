import { respond } from '@/mock-server/http'
import { getTheatre } from '@/mock-server/services/theatres'
import { connection } from 'next/server'

/** GET /theatres/:theatreId */
export async function GET(
    _request: Request,
    { params }: RouteContext<'/api/mock/theatres/[theatreId]'>
) {
    await connection()
    const { theatreId } = await params
    return respond(() => getTheatre(theatreId))
}
