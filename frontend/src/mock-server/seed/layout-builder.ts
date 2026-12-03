import type { Seat, SeatLayout, SeatRow, SeatTier } from '@/types/theatre'

interface RowGroup {
    /** Row letters in this group, front to back, e.g. "ABCD". */
    rows: string
    tierId: string
    /** Seats in each row of this group. Fewer than the widest group = centred. */
    seatsPerRow: number
}

interface LayoutSpec {
    tiers: SeatTier[]
    groups: RowGroup[]
    /** Aisles come after these seat positions (counted in the widest row). */
    aislesAfter: number[]
}

/**
 * Builds a seat grid from a short description, so each theatre's layout
 * is a few readable lines instead of hundreds of seat objects.
 */
export function buildLayout({ tiers, groups, aislesAfter }: LayoutSpec): SeatLayout {
    const widestRow = Math.max(...groups.map((group) => group.seatsPerRow))
    const columns = widestRow + aislesAfter.length

    // Grid column for each seat position (0-based) in the widest row, skipping aisles.
    const seatPositionToColumn = (position: number) =>
        position + aislesAfter.filter((after) => position >= after).length

    const rows: SeatRow[] = groups.flatMap((group) =>
        group.rows.split('').map((rowLabel) => {
            const offset = Math.floor((widestRow - group.seatsPerRow) / 2)
            const seats: Seat[] = Array.from(
                { length: group.seatsPerRow },
                (_, index) => {
                    const number = index + 1
                    return {
                        id: `${rowLabel}${number}`,
                        label: `${rowLabel}${number}`,
                        row: rowLabel,
                        number,
                        column: seatPositionToColumn(index + offset),
                        tierId: group.tierId,
                    }
                }
            )
            return { label: rowLabel, tierId: group.tierId, seats }
        })
    )

    return { columns, rows, tiers }
}
