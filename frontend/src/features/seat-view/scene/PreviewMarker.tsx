import type { SeatPosition } from '@/features/seat-view/lib/hall-geometry'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, type Mesh } from 'three'

/** A pulsing beam of light above the previewed seat, shown in the hall overview. */
export function PreviewMarker({ position }: { position: SeatPosition }) {
    const beam = useRef<Mesh>(null)

    useFrame(({ clock }) => {
        if (!beam.current) return
        const pulse = 0.75 + Math.sin(clock.elapsedTime * 3) * 0.25
        beam.current.scale.set(pulse, 1, pulse)
    })

    return (
        <mesh ref={beam} position={[position.x, position.floorY + 2.5, position.z]}>
            <cylinderGeometry args={[0.3, 0.05, 4, 24, 1, true]} />
            <meshBasicMaterial
                color="#f5b942"
                transparent
                opacity={0.35}
                blending={AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
            />
        </mesh>
    )
}
