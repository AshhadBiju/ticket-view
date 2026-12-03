import { readJson, respond } from '@/mock-server/http'
import { createShow, listAdminShows } from '@/mock-server/services/admin'
import type { CreateShowRequest } from '@/types/show'

/** GET /admin/shows?theatreId=... */
export async function GET(request: Request) {
    const theatreId = new URL(request.url).searchParams.get('theatreId')
    return respond(() => listAdminShows(theatreId, new Date()))
}

/** POST /admin/shows */
export async function POST(request: Request) {
    return respond(async () => {
        const body = await readJson<CreateShowRequest>(request)
        return createShow(body, new Date())
    }, 201)
}
