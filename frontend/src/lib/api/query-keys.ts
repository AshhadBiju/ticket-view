/**
 * Every TanStack Query cache key in one place, so invalidation is easy to follow:
 * queryClient.invalidateQueries({ queryKey: queryKeys.seatMap(showId) })
 */
export const queryKeys = {
    theatres: () => ['theatres'] as const,
    theatre: (theatreId: string) => ['theatres', theatreId] as const,
    theatreShows: (theatreId: string) => ['theatres', theatreId, 'shows'] as const,
    seatMap: (showId: string) => ['shows', showId, 'seats'] as const,
    hold: (holdId: string) => ['holds', holdId] as const,
    booking: (bookingId: string) => ['bookings', bookingId] as const,
    bookingsByPhone: (phone: string) => ['bookings', 'by-phone', phone] as const,
    adminShows: (theatreId: string) => ['admin', 'shows', theatreId] as const,
}
