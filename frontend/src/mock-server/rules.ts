/**
 * Business rules. The real backend should use the same values.
 * Based on how BookMyShow and District work.
 */
export const RULES = {
    /** Seats stay reserved for this long while the user checks out. */
    holdDurationMs: 5 * 60 * 1000,
    /** BookMyShow and District cap a single booking at 10 seats. */
    maxSeatsPerBooking: 10,
    /** Cancellation is accepted until this many minutes before the show starts. */
    cancellationCutoffMinutes: 20,
    /** Kept from the refund per cancelled seat. */
    processingFeePerSeat: 25,
    /** Charged per seat for 3D shows. */
    glassesFeePerSeat: 30,
    /** Cleaning time required between two shows on the same screen. */
    cleaningBufferMinutes: 15,
} as const
