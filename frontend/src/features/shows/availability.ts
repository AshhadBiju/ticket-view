import type { Show } from '@/types/show'

export type ShowAvailability =
    'started' | 'sold-out' | 'almost-full' | 'filling-fast' | 'available'

/** BookMyShow-style availability label for a show time chip. */
export function getShowAvailability(show: Show, now: number): ShowAvailability {
    if (new Date(show.startsAt).getTime() <= now) return 'started'
    if (show.availableSeats === 0) return 'sold-out'

    const freeShare = show.availableSeats / show.totalSeats
    if (freeShare < 0.2) return 'almost-full'
    if (freeShare < 0.5) return 'filling-fast'
    return 'available'
}

export const AVAILABILITY_LABELS: Record<ShowAvailability, string> = {
    started: 'Started',
    'sold-out': 'Sold out',
    'almost-full': 'Almost full',
    'filling-fast': 'Filling fast',
    available: 'Available',
}
