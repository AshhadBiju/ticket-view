import { seedDatabase } from '@/mock-server/seed/seed-database'
import type { Movie, Projection } from '@/types/show'
import type { PriceBreakdown, Refund } from '@/types/booking'
import type { Theatre } from '@/types/theatre'

/*
 * The mock "database". Records are kept close to how a SQL schema would store them:
 * shows, holds and bookings reference seats by id, and derived values
 * (seat status, availability) are calculated when read.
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
    theatres: Theatre[]
    shows: ShowRecord[]
    holds: HoldRecord[]
    bookings: BookingRecord[]
    /** Idempotency-Key -> booking id, so a retried "Confirm" never books twice. */
    idempotencyKeys: Map<string, string>
}

// Stored on globalThis so the data survives hot reloads in development.
const globalStore = globalThis as typeof globalThis & { __mockDatabase?: MockDatabase }

export function getDb(): MockDatabase {
    globalStore.__mockDatabase ??= seedDatabase(new Date())
    return globalStore.__mockDatabase
}
