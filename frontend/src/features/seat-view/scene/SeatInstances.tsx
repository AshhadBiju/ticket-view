import type { HallModel } from '@/features/seat-view/lib/hall-geometry'
import type { SeatStatus } from '@/types/show'
import type { Theatre } from '@/types/theatre'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three'

const FABRIC_COLOR = new Color('#7a1f27')
const SELECTED_COLOR = new Color('#f2555a')
const PREVIEW_COLOR = new Color('#f5b942')
const PERSON_COLOR = new Color('#0d0b0c')

interface SeatInstancesProps {
    theatre: Theatre
    hall: HallModel
    seatStatus: Record<string, SeatStatus>
    selectedIds: string[]
    previewSeatId: string | null
    mode: 'seat' | 'hall'
}

const HIDDEN = new Vector3(0, 0, 0)
const VISIBLE = new Vector3(1, 1, 1)
const NO_ROTATION = new Quaternion()

/**
 * All seats in a few draw calls using instancing (one mesh, many copies).
 * Booked or held seats get a person sitting in them, so in the seat view
 * you see heads in front of you like in a real cinema.
 */
export function SeatInstances({
    theatre,
    hall,
    seatStatus,
    selectedIds,
    previewSeatId,
    mode,
}: SeatInstancesProps) {
    const seats = useMemo(
        () => theatre.layout.rows.flatMap((row) => row.seats),
        [theatre]
    )
    const seatWidth = theatre.geometry.seatWidthM

    const backs = useRef<InstancedMesh>(null)
    const cushions = useRef<InstancedMesh>(null)
    const heads = useRef<InstancedMesh>(null)
    const bodies = useRef<InstancedMesh>(null)

    useLayoutEffect(() => {
        const meshes = [backs.current, cushions.current, heads.current, bodies.current]
        if (meshes.some((mesh) => !mesh)) return
        const [backMesh, cushionMesh, headMesh, bodyMesh] = meshes as InstancedMesh[]

        const matrix = new Matrix4()
        const selected = new Set(selectedIds)

        const place = (
            mesh: InstancedMesh,
            index: number,
            position: Vector3,
            visible: boolean
        ) => {
            matrix.compose(position, NO_ROTATION, visible ? VISIBLE : HIDDEN)
            mesh.setMatrixAt(index, matrix)
        }

        seats.forEach((seat, index) => {
            const { x, z, floorY } = hall.seatPositions.get(seat.id)!
            // In the seat view the camera sits in this seat, so hide it.
            const isOwnSeat = mode === 'seat' && seat.id === previewSeatId
            const isOccupied =
                !selected.has(seat.id) &&
                (seatStatus[seat.id] ?? 'BOOKED') !== 'AVAILABLE'

            place(backMesh, index, new Vector3(x, floorY + 0.8, z + 0.32), !isOwnSeat)
            place(cushionMesh, index, new Vector3(x, floorY + 0.45, z + 0.05), !isOwnSeat)
            place(headMesh, index, new Vector3(x, floorY + 1.2, z + 0.12), isOccupied)
            place(bodyMesh, index, new Vector3(x, floorY + 0.8, z + 0.18), isOccupied)

            const color = selected.has(seat.id)
                ? SELECTED_COLOR
                : mode === 'hall' && seat.id === previewSeatId
                  ? PREVIEW_COLOR
                  : FABRIC_COLOR
            backMesh.setColorAt(index, color)
            cushionMesh.setColorAt(index, color)
            headMesh.setColorAt(index, PERSON_COLOR)
            bodyMesh.setColorAt(index, PERSON_COLOR)
        })

        meshes.forEach((mesh) => {
            mesh!.instanceMatrix.needsUpdate = true
            if (mesh!.instanceColor) mesh!.instanceColor.needsUpdate = true
            mesh!.computeBoundingSphere()
        })
    }, [seats, hall, seatStatus, selectedIds, previewSeatId, mode])

    const count = seats.length
    return (
        <group>
            <instancedMesh ref={backs} args={[undefined, undefined, count]}>
                <boxGeometry args={[seatWidth * 0.86, 0.75, 0.12]} />
                <meshStandardMaterial roughness={0.9} />
            </instancedMesh>
            <instancedMesh ref={cushions} args={[undefined, undefined, count]}>
                <boxGeometry args={[seatWidth * 0.86, 0.16, 0.5]} />
                <meshStandardMaterial roughness={0.9} />
            </instancedMesh>
            <instancedMesh ref={heads} args={[undefined, undefined, count]}>
                <sphereGeometry args={[0.12, 16, 12]} />
                <meshStandardMaterial roughness={0.6} />
            </instancedMesh>
            <instancedMesh ref={bodies} args={[undefined, undefined, count]}>
                <capsuleGeometry args={[0.17, 0.35, 4, 12]} />
                <meshStandardMaterial roughness={0.8} />
            </instancedMesh>
        </group>
    )
}
