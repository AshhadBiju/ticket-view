import { createId } from '@/lib/id'
import { isValidPhone, normalizePhone } from '@/lib/phone'
import { MockApiError, notFound, validationError } from '@/mock-server/errors'
import { assertShowNotStarted, findHold } from '@/mock-server/services/holds'
import { findShow, findTheatre, toBooking } from '@/mock-server/services/mappers'
import { calculatePrice, getCancellationPolicy } from '@/mock-server/services/pricing'
import { getBookedSeatIds } from '@/mock-server/services/seat-status'
import { getDb, type BookingRecord } from '@/mock-server/store'
import type { Booking, CreateBookingRequest } from '@/types/booking'

function createReference(): string {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const random = Array.from(
        { length: 5 },
        () => alphabet[Math.floor(Math.random() * alphabet.length)]
    )
    return `BK${random.join('')}`
}

function validateCustomer(customerName: unknown, phone: unknown) {
    const fields: Record<string, string> = {}
    const name = typeof customerName === 'string' ? customerName.trim() : ''

    if (name.length < 2) fields.customerName = 'Enter your name.'
    else if (name.length > 60) fields.customerName = 'Name must be 60 characters or less.'

    if (typeof phone !== 'string' || !isValidPhone(phone)) {
        fields.phone = 'Enter a valid 10 digit mobile number.'
    }

    if (Object.keys(fields).length > 0) {
        throw validationError('Please check your details.', fields)
    }
    return { name, phone: normalizePhone(phone as string) }
}

/**
 * Turns an active hold into a confirmed booking.
 * The Idempotency-Key makes a double click or network retry return the same booking.
 */
export function createBooking(
    body: Partial<CreateBookingRequest>,
    idempotencyKey: string | null,
    now: Date
): Booking {
    const db = getDb()

    if (idempotencyKey) {
        const existingId = db.idempotencyKeys[idempotencyKey]
        const existing = db.bookings.find((booking) => booking.id === existingId)
        if (existing) return toBooking(db, existing, now)
    }

    if (!body.holdId) throw validationError('holdId is required.')
    const hold = findHold(db, body.holdId, now)
    const { name, phone } = validateCustomer(body.customerName, body.phone)

    const show = findShow(db, hold.showId)
    const theatre = findTheatre(db, show.theatreId)
    assertShowNotStarted(show.startsAt, now)

    // Holds already block other users; this is a final safety check.
    const booked = getBookedSeatIds(db, show.id)
    const conflicts = hold.seatIds.filter((seatId) => booked.has(seatId))
    if (conflicts.length > 0) {
        throw new MockApiError(
            409,
            'SEATS_UNAVAILABLE',
            'Some seats are no longer available.',
            {
                seatIds: conflicts,
            }
        )
    }

    const booking: BookingRecord = {
        id: createId(),
        reference: createReference(),
        showId: show.id,
        seatIds: hold.seatIds,
        customerName: name,
        phone,
        status: 'CONFIRMED',
        price: calculatePrice(theatre, show, hold.seatIds),
        createdAt: now.toISOString(),
    }

    db.bookings.push(booking)
    db.holds = db.holds.filter((item) => item.id !== hold.id)
    if (idempotencyKey) db.idempotencyKeys[idempotencyKey] = booking.id

    return toBooking(db, booking, now)
}

export function getBooking(bookingId: string, now: Date): Booking {
    const db = getDb()
    const booking = db.bookings.find((item) => item.id === bookingId)
    if (!booking) throw notFound('Booking not found.')
    return toBooking(db, booking, now)
}

/** All bookings for a phone number, newest show first. */
export function listBookingsByPhone(phone: string | null, now: Date): Booking[] {
    if (!phone || !isValidPhone(phone)) {
        throw validationError('Enter a valid 10 digit mobile number.', {
            phone: 'Enter a valid 10 digit mobile number.',
        })
    }
    const db = getDb()
    const normalized = normalizePhone(phone)

    return db.bookings
        .filter((booking) => booking.phone === normalized)
        .map((booking) => toBooking(db, booking, now))
        .sort((a, b) => b.show.startsAt.localeCompare(a.show.startsAt))
}

/** Cancels a booking, frees its seats and records the refund (minus processing fee). */
export function cancelBooking(bookingId: string, phone: unknown, now: Date): Booking {
    const db = getDb()
    const booking = db.bookings.find((item) => item.id === bookingId)
    if (!booking) throw notFound('Booking not found.')

    if (typeof phone !== 'string' || normalizePhone(phone) !== booking.phone) {
        throw new MockApiError(
            403,
            'PHONE_MISMATCH',
            'This booking belongs to a different phone number.'
        )
    }
    if (booking.status === 'CANCELLED') {
        throw new MockApiError(
            409,
            'ALREADY_CANCELLED',
            'This booking is already cancelled.'
        )
    }

    const show = findShow(db, booking.showId)
    const policy = getCancellationPolicy(
        show,
        booking.status,
        booking.seatIds.length,
        booking.price.total,
        now
    )
    if (!policy.allowed) {
        throw new MockApiError(
            422,
            'CANCELLATION_CLOSED',
            policy.reason ?? 'Cancellation is closed.'
        )
    }

    booking.status = 'CANCELLED'
    booking.cancelledAt = now.toISOString()
    booking.refund = { amount: policy.refundAmount, processingFee: policy.processingFee }

    return toBooking(db, booking, now)
}
