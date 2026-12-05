import { toDateKey } from '@/lib/format'
import { seedDatabase } from '@/mock-server/seed/seed-database'
import type { PriceBreakdown, Refund } from '@/types/booking'
import type { Movie, Projection } from '@/types/show'
import type { Theatre } from '@/types/theatre'

/*
 * The mock "database". Records are kept close to how a SQL schema would store them:
 * shows, holds and bookings reference seats by id, and derived values
 * (seat status, availability) are calculated when read.
 *
 * It is saved to localStorage, so bookings survive a page refresh and every tab
 * of the app sees the same data.
 */

export interface ShowRecord {
    id: string
    theatreId: string
    movie: Movie
    projection: Projection
    startsAt: string
    endsAt: string
    glassesFee: number
}

export interface HoldRecord {
    id: string
    showId: string
    seatIds: string[]
    /** Epoch milliseconds. */
    expiresAt: number
}

export interface BookingRecord {
    id: string
    reference: string
    showId: string
    seatIds: string[]
    customerName: string
    phone: string
    status: 'CONFIRMED' | 'CANCELLED'
    price: PriceBreakdown
    createdAt: string
    cancelledAt?: string
    refund?: Refund
}

export interface MockDatabase {
    /** Day the shows were generated for (YYYY-MM-DD). Shows start from this day. */
    seededOn: string
    theatres: Theatre[]
    shows: ShowRecord[]
    holds: HoldRecord[]
    bookings: BookingRecord[]
    /** Idempotency-Key -> booking id, so a retried "Confirm" never books twice. */
    idempotencyKeys: Record<string, string>
}

/** Bump the version when the shape of MockDatabase changes, so old saved data is dropped. */
const STORAGE_KEY = 'reelseat:mock-db:v1'

let db: MockDatabase | null = null

/** The database for the request being handled. Call `loadDb()` first. */
export function getDb(): MockDatabase {
    db ??= loadDb()
    return db
}

/**
 * Reads the latest saved copy (another tab may have changed it).
 * Seeds a fresh database the first time, and on a new day so there are always
 * upcoming shows to book.
 */
export function loadDb(now = new Date()): MockDatabase {
    const saved = readSaved()
    db = saved && saved.seededOn === toDateKey(now) ? saved : seedDatabase(now)
    return db
}

export function saveDb() {
    if (!db) return
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
    } catch {
        // Storage is full or blocked (private mode): data still works until a refresh.
    }
}

function readSaved(): MockDatabase | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        return raw ? (JSON.parse(raw) as MockDatabase) : null
    } catch {
        return null
    }
}
