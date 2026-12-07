import type { QueryClient } from '@tanstack/react-query'

/**
 * Every TanStack Query cache key in one place, so invalidation is easy to follow:
 * queryClient.invalidateQueries({ queryKey: queryKeys.seatMap(showId) })
 *
 * Keys are hierarchical: invalidating a prefix such as ['admin', 'shows'] also
 * invalidates every key that starts with it.
 */
export const queryKeys = {
    theatres: () => ['theatres'] as const,
    theatre: (theatreId: string) => ['theatres', theatreId] as const,
    theatreShows: (theatreId: string) => ['theatres', theatreId, 'shows'] as const,
    seatMaps: () => ['shows'] as const,
    seatMap: (showId: string) => ['shows', showId, 'seats'] as const,
    hold: (holdId: string) => ['holds', holdId] as const,
    booking: (bookingId: string) => ['bookings', bookingId] as const,
    bookingsByPhone: (phone: string) => ['bookings', 'by-phone', phone] as const,
    allAdminShows: () => ['admin', 'shows'] as const,
    adminShows: (theatreId: string) => ['admin', 'shows', theatreId] as const,
}

/**
 * Seats of a show changed (held, released, booked or cancelled): refresh every
 * view that shows its availability. Only queries currently on screen refetch
 * right away; the rest refetch the next time they are shown.
 */
export function invalidateShowAvailability(
    queryClient: QueryClient,
    show: { id: string; theatreId: string }
) {
    queryClient.invalidateQueries({ queryKey: queryKeys.seatMap(show.id) })
    queryClient.invalidateQueries({ queryKey: queryKeys.theatreShows(show.theatreId) })
    queryClient.invalidateQueries({ queryKey: queryKeys.allAdminShows() })
}

/**
 * A hold was used up (booked or released). Mark it stale without refetching: the
 * checkout page is usually still on screen for a moment and a refetch would only
 * return "not found". If the user navigates back to it, it refetches and shows
 * that the checkout is no longer available.
 */
export function invalidateHold(queryClient: QueryClient, holdId: string) {
    queryClient.invalidateQueries({
        queryKey: queryKeys.hold(holdId),
        refetchType: 'none',
    })
}
