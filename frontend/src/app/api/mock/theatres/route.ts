import { respond } from '@/mock-server/http'
import { listTheatres } from '@/mock-server/services/theatres'
import { connection } from 'next/server'

/** GET /theatres */
export async function GET() {
    // Opt out of prerendering: the data lives in memory and changes per request.
    await connection()
    return respond(() => listTheatres())
}
