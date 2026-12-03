import type { HallGeometry, Seat, SeatLayout } from '@/types/theatre'

/**
 * Coordinate system used by the seat view (all values in metres):
 *  - x: sideways, 0 is the centre line of the hall, positive is to the right
 *  - y: up, 0 is the floor at the front of the hall
 *  - z: distance from the screen, growing towards the back of the hall
 */
export interface SeatPosition {
    x: number
    /** Height of a seated viewer's eyes. */
    eyeY: number
    /** Height of the floor under this row (stadium seating rises row by row). */
    floorY: number
    z: number
}

/** Average eye height of a seated adult above the floor. */
export const SEATED_EYE_HEIGHT_M = 1.15

/**
 * Works out the x position of every grid column.
 * A column that has no seat in any row is treated as an aisle and gets `aisleWidthM`.
 */
export function getColumnCentres(layout: SeatLayout, geometry: HallGeometry): number[] {
    const usedColumns = new Set(
        layout.rows.flatMap((row) => row.seats.map((seat) => seat.column))
    )

    const widths = Array.from({ length: layout.columns }, (_, column) =>
        usedColumns.has(column) ? geometry.seatWidthM : geometry.aisleWidthM
    )
    const totalWidth = widths.reduce((sum, width) => sum + width, 0)

    let left = -totalWidth / 2
    return widths.map((width) => {
        const centre = left + width / 2
        left += width
        return centre
    })
}

export function getRowIndex(layout: SeatLayout, rowLabel: string): number {
    return layout.rows.findIndex((row) => row.label === rowLabel)
}

export function getSeatPosition(
    seat: Seat,
    layout: SeatLayout,
    geometry: HallGeometry,
    columnCentres = getColumnCentres(layout, geometry)
): SeatPosition {
    const rowIndex = Math.max(0, getRowIndex(layout, seat.row))
    const floorY = rowIndex * geometry.rowRiseM

    return {
        x: columnCentres[seat.column] ?? 0,
        floorY,
        eyeY: floorY + SEATED_EYE_HEIGHT_M,
        z: geometry.firstRowDistanceM + rowIndex * geometry.rowSpacingM,
    }
}

export interface HallModel {
    width: number
    depth: number
    ceilingHeight: number
    /** Floor height of the last (highest) row. */
    backFloorY: number
    /** Position of every seat, keyed by seat id. */
    seatPositions: Map<string, SeatPosition>
    /** One entry per row, front to back: where its riser (step) is. */
    rows: { label: string; z: number; floorY: number }[]
}

/** Everything the 3D scene needs, calculated once per theatre. */
export function buildHallModel(
    layout: SeatLayout,
    geometry: HallGeometry,
    screenWidthM: number
): HallModel {
    const columnCentres = getColumnCentres(layout, geometry)
    const seatPositions = new Map<string, SeatPosition>()
    layout.rows.forEach((row) =>
        row.seats.forEach((seat) =>
            seatPositions.set(
                seat.id,
                getSeatPosition(seat, layout, geometry, columnCentres)
            )
        )
    )

    const rows = layout.rows.map((row, index) => ({
        label: row.label,
        z: geometry.firstRowDistanceM + index * geometry.rowSpacingM,
        floorY: index * geometry.rowRiseM,
    }))

    const size = getHallSize(layout, geometry, screenWidthM)
    return {
        ...size,
        ceilingHeight: Math.max(geometry.ceilingHeightM, size.backFloorY + 3),
        seatPositions,
        rows,
    }
}

/** Overall size of the hall, used to build the 3D room around the seats. */
export function getHallSize(
    layout: SeatLayout,
    geometry: HallGeometry,
    screenWidthM: number
) {
    const columnCentres = getColumnCentres(layout, geometry)
    const seatingWidth =
        (columnCentres.at(-1) ?? 0) - (columnCentres[0] ?? 0) + geometry.seatWidthM * 2

    return {
        width: Math.max(seatingWidth, screenWidthM) + 4,
        depth:
            geometry.firstRowDistanceM +
            Math.max(0, layout.rows.length - 1) * geometry.rowSpacingM +
            3,
        backFloorY: Math.max(0, layout.rows.length - 1) * geometry.rowRiseM,
    }
}
