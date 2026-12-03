import { apiRequest } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import type { Show } from '@/types/show'
import type { TheatreSummary } from '@/types/theatre'
import { useQuery } from '@tanstack/react-query'

export const fetchTheatres = () => apiRequest<TheatreSummary[]>('/theatres')

export const fetchTheatre = (theatreId: string) =>
    apiRequest<TheatreSummary>(`/theatres/${encodeURIComponent(theatreId)}`)

export const fetchTheatreShows = (theatreId: string) =>
    apiRequest<Show[]>(`/theatres/${encodeURIComponent(theatreId)}/shows`)

export function useTheatres() {
    return useQuery({ queryKey: queryKeys.theatres(), queryFn: fetchTheatres })
}

export function useTheatre(theatreId: string) {
    return useQuery({
        queryKey: queryKeys.theatre(theatreId),
        queryFn: () => fetchTheatre(theatreId),
    })
}

export function useTheatreShows(theatreId: string) {
    return useQuery({
        queryKey: queryKeys.theatreShows(theatreId),
        queryFn: () => fetchTheatreShows(theatreId),
        // Seat availability on the show time chips changes as people book.
        refetchInterval: 30_000,
    })
}
