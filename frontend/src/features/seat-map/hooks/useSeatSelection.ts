import type { SeatStatus } from '@/types/show'
import { useCallback, useState } from 'react'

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

    const validIds = selectedIds.filter((id) => seatStatus[id] === 'AVAILABLE')
    const lostIds = selectedIds.filter((id) => seatStatus[id] !== 'AVAILABLE')

    const toggle = useCallback(
        (seatId: string): ToggleResult => {
            if (selectedIds.includes(seatId)) {
                setSelectedIds((ids) => ids.filter((id) => id !== seatId))
                return 'removed'
            }
            if (validIds.length >= maxSeats) return 'limit-reached'
            // Picking a new seat also clears seats that were lost to other users.
            setSelectedIds((ids) => [
                ...ids.filter((id) => seatStatus[id] === 'AVAILABLE'),
                seatId,
            ])
            return 'added'
        },
        [selectedIds, validIds.length, maxSeats, seatStatus]
    )

    const remove = useCallback((seatIds: string[]) => {
        setSelectedIds((ids) => ids.filter((id) => !seatIds.includes(id)))
    }, [])

    const clear = useCallback(() => setSelectedIds([]), [])

    return { validIds, lostIds, toggle, remove, clear }
}
