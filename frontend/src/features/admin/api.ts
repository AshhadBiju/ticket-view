import { apiRequest } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import type { CreateShowRequest, ShowWithTheatre } from '@/types/show'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const fetchAdminShows = (theatreId: string) =>
    apiRequest<ShowWithTheatre[]>('/admin/shows', { query: { theatreId } })

export const createShow = (body: CreateShowRequest) =>
    apiRequest<ShowWithTheatre>('/admin/shows', { method: 'POST', body })

export function useAdminShows(theatreId: string) {
    return useQuery({
        queryKey: queryKeys.adminShows(theatreId),
        queryFn: () => fetchAdminShows(theatreId),
        enabled: Boolean(theatreId),
    })
}

export function useCreateShow() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: createShow,
        onSuccess: (show) => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.adminShows(show.theatreId),
            })
            queryClient.invalidateQueries({
                queryKey: queryKeys.theatreShows(show.theatreId),
            })
        },
    })
}
