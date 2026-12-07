import { SEAT_MAP_REFRESH_MS } from '@/config/site'
import { apiRequest } from '@/lib/api/client'
import { invalidateShowAvailability, queryKeys } from '@/lib/api/query-keys'
import type { CreateHoldRequest, Hold } from '@/types/booking'
import type { ShowSeatMap } from '@/types/show'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const fetchSeatMap = (showId: string) =>
    apiRequest<ShowSeatMap>(`/shows/${encodeURIComponent(showId)}/seats`)

export const createHold = (showId: string, body: CreateHoldRequest) =>
    apiRequest<Hold>(`/shows/${encodeURIComponent(showId)}/holds`, {
        method: 'POST',
        body,
    })

/**
 * Live seat map. Refreshes every few seconds and when the tab regains focus,
 * so seats other people take show up without reloading.
 */
export function useSeatMap(showId: string) {
    return useQuery({
        queryKey: queryKeys.seatMap(showId),
        queryFn: () => fetchSeatMap(showId),
        refetchInterval: SEAT_MAP_REFRESH_MS,
        refetchIntervalInBackground: false,
        staleTime: 0,
    })
}

export function useCreateHold(showId: string) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (seatIds: string[]) => createHold(showId, { seatIds }),
        onSuccess: (hold) => {
            // The response is the full hold, so the checkout page can render it at once
            // instead of fetching it again.
            queryClient.setQueryData(queryKeys.hold(hold.id), hold)
            invalidateShowAvailability(queryClient, hold.show)
        },
    })
}
