import { apiRequest } from '@/lib/api/client'
import {
    invalidateHold,
    invalidateShowAvailability,
    queryKeys,
} from '@/lib/api/query-keys'
import type { Booking, CreateBookingRequest, Hold } from '@/types/booking'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const fetchHold = (holdId: string) =>
    apiRequest<Hold>(`/holds/${encodeURIComponent(holdId)}`)

export const releaseHold = (holdId: string) =>
    apiRequest<void>(`/holds/${encodeURIComponent(holdId)}`, { method: 'DELETE' })

export const createBooking = (body: CreateBookingRequest, idempotencyKey: string) =>
    apiRequest<Booking>('/bookings', {
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
    })

export const fetchBooking = (bookingId: string) =>
    apiRequest<Booking>(`/bookings/${encodeURIComponent(bookingId)}`)

export const fetchBookingsByPhone = (phone: string) =>
    apiRequest<Booking[]>('/bookings', { query: { phone } })

export const cancelBooking = (bookingId: string, phone: string) =>
    apiRequest<Booking>(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
        method: 'POST',
        body: { phone },
    })

export function useHold(holdId: string) {
    return useQuery({
        queryKey: queryKeys.hold(holdId),
        queryFn: () => fetchHold(holdId),
        // The hold only changes by expiring, which the countdown handles locally.
        refetchOnWindowFocus: false,
        staleTime: Infinity,
    })
}

export function useReleaseHold() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: releaseHold,
        onSuccess: (_, holdId) => {
            const hold = queryClient.getQueryData<Hold>(queryKeys.hold(holdId))
            invalidateHold(queryClient, holdId)
            if (hold) invalidateShowAvailability(queryClient, hold.show)
            else queryClient.invalidateQueries({ queryKey: queryKeys.seatMaps() })
        },
    })
}

export function useCreateBooking() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({
            body,
            idempotencyKey,
        }: {
            body: CreateBookingRequest
            idempotencyKey: string
        }) => createBooking(body, idempotencyKey),
        onSuccess: (booking, { body }) => {
            // The ticket page shows this booking straight away, without a request.
            queryClient.setQueryData(queryKeys.booking(booking.id), booking)
            invalidateHold(queryClient, body.holdId)
            invalidateShowAvailability(queryClient, booking.show)
            queryClient.invalidateQueries({
                queryKey: queryKeys.bookingsByPhone(booking.phone),
            })
        },
    })
}

export function useBooking(bookingId: string) {
    return useQuery({
        queryKey: queryKeys.booking(bookingId),
        queryFn: () => fetchBooking(bookingId),
    })
}

export function useBookingsByPhone(phone: string | null) {
    return useQuery({
        queryKey: queryKeys.bookingsByPhone(phone ?? ''),
        queryFn: () => fetchBookingsByPhone(phone!),
        enabled: Boolean(phone),
    })
}

export function useCancelBooking() {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({ bookingId, phone }: { bookingId: string; phone: string }) =>
            cancelBooking(bookingId, phone),
        onSuccess: (booking) => {
            queryClient.setQueryData(queryKeys.booking(booking.id), booking)
            queryClient.invalidateQueries({
                queryKey: queryKeys.bookingsByPhone(booking.phone),
            })
            // The cancelled seats are free again.
            invalidateShowAvailability(queryClient, booking.show)
        },
    })
}
