import type { HallModel, SeatPosition } from '@/features/seat-view/lib/hall-geometry'
import type { LookState } from '@/features/seat-view/scene/use-look-controls'
import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'

interface CameraRigProps {
    mode: 'seat' | 'hall'
    hall: HallModel
    seat: SeatPosition
    screenCentreY: number
    look: RefObject<LookState>
}

const SEAT_FOV = 60
const HALL_FOV = 45
/** Higher = camera catches up with its target faster. */
const SMOOTHING = 5

/**
 * Moves the camera every frame:
 * - Seat mode: at the viewer's eye height in the chosen seat, looking at the
 *   screen; dragging turns your head.
 * - Hall mode: orbits the whole hall from above.
 * The camera glides between positions, so switching seats or modes animates.
 */
export function CameraRig({ mode, hall, seat, screenCentreY, look }: CameraRigProps) {
    const currentPosition = useRef<Vector3 | null>(null)
    const currentTarget = useRef(new Vector3(0, screenCentreY, 0))
    const targetPosition = useRef(new Vector3())
    const targetLookAt = useRef(new Vector3())

    useFrame((state, delta) => {
        const camera = state.camera as PerspectiveCamera
        const input = look.current

        if (mode === 'seat') {
            // Direction from the eyes to the centre of the screen.
            const toScreen = new Vector3(-seat.x, screenCentreY - seat.eyeY, -seat.z)
            const baseYaw = Math.atan2(toScreen.x, -toScreen.z)
            const basePitch = Math.atan2(toScreen.y, Math.hypot(toScreen.x, toScreen.z))
            const yaw = baseYaw + input.yaw
            const pitch = basePitch + input.pitch

            targetPosition.current.set(seat.x, seat.eyeY, seat.z)
            targetLookAt.current.set(
                seat.x + Math.sin(yaw) * Math.cos(pitch),
                seat.eyeY + Math.sin(pitch),
                seat.z - Math.cos(yaw) * Math.cos(pitch)
            )
        } else {
            const centre = new Vector3(0, hall.backFloorY / 2 + 1, hall.depth / 2)
            const radius = Math.max(hall.width, hall.depth) * 1.15
            const azimuth = 0.55 + input.yaw
            const elevation = 0.6 + input.pitch

            targetPosition.current.set(
                centre.x + Math.sin(azimuth) * Math.cos(elevation) * radius,
                centre.y + Math.sin(elevation) * radius,
                centre.z + Math.cos(azimuth) * Math.cos(elevation) * radius
            )
            targetLookAt.current.copy(centre)
        }

        // First frame: jump straight to the target instead of flying in from (0,0,0).
        if (!currentPosition.current) {
            currentPosition.current = targetPosition.current.clone()
            currentTarget.current.copy(targetLookAt.current)
        }

        const blend = 1 - Math.exp(-SMOOTHING * delta)
        currentPosition.current.lerp(targetPosition.current, blend)
        currentTarget.current.lerp(targetLookAt.current, blend)
        camera.position.copy(currentPosition.current)
        camera.lookAt(currentTarget.current)

        const baseFov = mode === 'seat' ? SEAT_FOV : HALL_FOV
        const targetFov = baseFov / input.zoom
        if (Math.abs(camera.fov - targetFov) > 0.01) {
            camera.fov = MathUtils.lerp(camera.fov, targetFov, blend)
            camera.updateProjectionMatrix()
        }
    })

    return null
}
