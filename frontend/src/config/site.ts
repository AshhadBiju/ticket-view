/** App-wide settings. Change the name, nav or business rules here. */
export const SITE = {
    name: 'TicketView',
    description: 'Book cinema seats and see the view from your seat before you buy.',
    /**
     * All theatres are in India, so show times are displayed in IST for everyone,
     * regardless of the viewer's device timezone (like a printed ticket).
     */
    timeZone: 'Asia/Kolkata',
    /** IST has no daylight saving, so a fixed offset is safe. */
    timeZoneOffset: '+05:30',
    locale: 'en-IN',
    currency: 'INR',
} as const

export const NAV_LINKS = [
    { href: '/', label: 'Theatres' },
    { href: '/bookings', label: 'My bookings' },
    { href: '/admin', label: 'Admin' },
] as const

/** How often the seat map refreshes so users see seats others just took. */
export const SEAT_MAP_REFRESH_MS = 5_000

/** Length of a seat hold. Must match the backend; used for the countdown bar. */
export const HOLD_DURATION_MS = 5 * 60_000

/** Shown as a hint in the admin form. The backend decides the actual fee per show. */
export const GLASSES_FEE_PER_SEAT = 30
