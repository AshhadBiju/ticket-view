import { readJson, respond } from '@/mock-server/http'
import { createHold } from '@/mock-server/services/holds'
import type { CreateHoldRequest } from '@/types/booking'

/** POST /shows/:showId/holds - reserve seats for 5 minutes. */
export async function POST(
    request: Request,
    { params }: RouteContext<'/api/mock/shows/[showId]/holds'>
) {
    const { showId } = await params
    return respond(async () => {
        const body = await readJson<CreateHoldRequest>(request)
        return createHold(showId, body.seatIds, new Date())
    }, 201)
}
