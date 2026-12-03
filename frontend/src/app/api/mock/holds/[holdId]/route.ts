import { respond } from '@/mock-server/http'
import { getHold, releaseHold } from '@/mock-server/services/holds'
import { connection } from 'next/server'

/** GET /holds/:holdId - 404 if unknown, 410 if expired. */
export async function GET(
    _request: Request,
    { params }: RouteContext<'/api/mock/holds/[holdId]'>
) {
    await connection()
    const { holdId } = await params
    return respond(() => getHold(holdId, new Date()))
}

/** DELETE /holds/:holdId - release the seats early. */
export async function DELETE(
    _request: Request,
    { params }: RouteContext<'/api/mock/holds/[holdId]'>
) {
    const { holdId } = await params
    releaseHold(holdId)
    return new Response(null, { status: 204 })
}
