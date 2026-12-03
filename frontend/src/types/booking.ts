import type { ShowWithTheatre } from '@/types/show'

export interface BookedSeat {
    id: string
    label: string
    tierName: string
    price: number
}

export interface PriceBreakdown {
    tickets: number
    /** 3D glasses fee for all seats. 0 for 2D shows. */
    glassesFee: number
    total: number
}

/** A temporary reservation of seats while the user checks out. */
export interface Hold {
    id: string
    show: ShowWithTheatre
    seats: BookedSeat[]
    price: PriceBreakdown
    /** ISO 8601 timestamp. After this the seats are released. */
    expiresAt: string
    serverTime: string
}

export interface CreateHoldRequest {
    seatIds: string[]
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export interface CancellationPolicy {
    /** Whether the booking can be cancelled right now. */
    allowed: boolean
    /** Why it cannot be cancelled, when `allowed` is false. */
    reason?: string
    /** ISO 8601 timestamp. Last moment a cancellation is accepted. */
    cutoffAt: string
    processingFee: number
    refundAmount: number
}

export interface Refund {
    amount: number
    processingFee: number
}

export interface Booking {
    id: string
    /** Short code shown to the user, e.g. "BK7F3K2". */
    reference: string
    status: BookingStatus
    show: ShowWithTheatre
    seats: BookedSeat[]
    customerName: string
    phone: string
    price: PriceBreakdown
    createdAt: string
    cancelledAt?: string
    refund?: Refund
    cancellation: CancellationPolicy
}

export interface CreateBookingRequest {
    holdId: string
    customerName: string
    phone: string
}

export interface CancelBookingRequest {
    /** Must match the phone on the booking. Stands in for real authentication. */
    phone: string
}
