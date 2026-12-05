import type { SeatStatus } from '@/types/show'
import { useCallback, useRef, useState } from 'react'

export type ToggleResult = 'added' | 'removed' | 'limit-reached'

/**
 * Seats the user picked on the map.
 *
 * The seat map refreshes in the background. If someone else books a seat the user
 * had picked, it shows up in `lostIds` (derived on every render, no effects needed)
 * so the UI can tell the user, and it is left out of `validIds` so it can never be
 * sent to the server.
 */
export function useSeatSelection(
    seatStatus: Record<string, SeatStatus>,
    maxSeats: number
) {
    const [selectedIds, setSelectedIds] = useState<string[]>([])

    // The newest selection, even before React re-renders. Without it, two quick clicks
    // would both see the old selection and could get past the seat limit.
    const latestIds = useRef<string[]>([])

    const update = useCallback((ids: string[]) => {
        latestIds.current = ids
        setSelectedIds(ids)
    }, [])

    const validIds = selectedIds.filter((id) => seatStatus[id] === 'AVAILABLE')
    const lostIds = selectedIds.filter((id) => seatStatus[id] !== 'AVAILABLE')

    const toggle = useCallback(
        (seatId: string): ToggleResult => {
            const ids = latestIds.current
            if (ids.includes(seatId)) {
                update(ids.filter((id) => id !== seatId))
                return 'removed'
            }

            // Picking a new seat also clears seats that were lost to other users.
            const stillAvailable = ids.filter((id) => seatStatus[id] === 'AVAILABLE')
            if (stillAvailable.length >= maxSeats) return 'limit-reached'

            update([...stillAvailable, seatId])
            return 'added'
        },
        [seatStatus, maxSeats, update]
    )

    const remove = useCallback(
        (seatIds: string[]) => {
            update(latestIds.current.filter((id) => !seatIds.includes(id)))
        },
        [update]
    )

    const clear = useCallback(() => update([]), [update])

    return { validIds, lostIds, toggle, remove, clear }
}
