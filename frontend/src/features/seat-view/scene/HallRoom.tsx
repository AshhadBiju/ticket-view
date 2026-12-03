import type { HallModel } from '@/features/seat-view/lib/hall-geometry'
import { BackSide } from 'three'

const WALL_COLOR = '#2a1a1c'
const CARPET_COLOR = '#1d1416'
const RISER_COLOR = '#241719'
const CURTAIN_COLOR = '#5c1219'
const SCONCE_COLOR = '#ffb46b'

interface HallRoomProps {
    hall: HallModel
    screenWidth: number
}

/**
 * Walls, floor, stepped risers and decoration.
 * The room is a box drawn from the inside only (BackSide): from a seat you see
 * every wall, and in the hall overview the walls facing the camera disappear,
 * like a doll's house.
 */
export function HallRoom({ hall, screenWidth }: HallRoomProps) {
    const roomDepth = hall.depth + 1
    const sconceRows = [0.3, 0.55, 0.8].map((share) => share * roomDepth)

    return (
        <group>
            {/* Walls and ceiling */}
            <mesh position={[0, hall.ceilingHeight / 2, roomDepth / 2 - 0.5]}>
                <boxGeometry args={[hall.width, hall.ceilingHeight, roomDepth]} />
                <meshStandardMaterial
                    color={WALL_COLOR}
                    side={BackSide}
                    roughness={0.95}
                />
            </mesh>

            {/* Front floor between the screen and the first row */}
            <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, roomDepth / 2 - 0.5]}>
                <planeGeometry args={[hall.width, roomDepth]} />
                <meshStandardMaterial color={CARPET_COLOR} roughness={1} />
            </mesh>

            {/* Stadium risers: one step per row */}
            {hall.rows
                .filter((row) => row.floorY > 0)
                .map((row, index, risers) => {
                    const nextZ = risers[index + 1]?.z ?? hall.depth
                    const depth = nextZ - row.z + 0.6
                    return (
                        <mesh
                            key={row.label}
                            position={[0, row.floorY / 2, row.z - 0.6 + depth / 2]}
                        >
                            <boxGeometry args={[hall.width - 0.02, row.floorY, depth]} />
                            <meshStandardMaterial color={RISER_COLOR} roughness={1} />
                        </mesh>
                    )
                })}

            {/* Curtains either side of the screen */}
            {[-1, 1].map((side) => (
                <mesh
                    key={side}
                    position={[
                        side * (screenWidth / 2 + (hall.width - screenWidth) / 4),
                        hall.ceilingHeight / 2,
                        0.15,
                    ]}
                >
                    <boxGeometry
                        args={[
                            Math.max(0.5, (hall.width - screenWidth) / 2 - 0.2),
                            hall.ceilingHeight,
                            0.2,
                        ]}
                    />
                    <meshStandardMaterial color={CURTAIN_COLOR} roughness={0.85} />
                </mesh>
            ))}

            {/* Warm wall lights */}
            {sconceRows.flatMap((z) =>
                [-1, 1].map((side) => (
                    <mesh
                        key={`${side}-${z}`}
                        position={[
                            side * (hall.width / 2 - 0.06),
                            hall.ceilingHeight * 0.45,
                            z,
                        ]}
                    >
                        <boxGeometry args={[0.08, 0.5, 0.18]} />
                        <meshBasicMaterial color={SCONCE_COLOR} toneMapped={false} />
                    </mesh>
                ))
            )}
        </group>
    )
}
