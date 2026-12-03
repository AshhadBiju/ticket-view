'use client'

import { buildHallModel } from '@/features/seat-view/lib/hall-geometry'
import { CameraRig } from '@/features/seat-view/scene/CameraRig'
import { CinemaScreen } from '@/features/seat-view/scene/CinemaScreen'
import { HallRoom } from '@/features/seat-view/scene/HallRoom'
import { PreviewMarker } from '@/features/seat-view/scene/PreviewMarker'
import { SeatInstances } from '@/features/seat-view/scene/SeatInstances'
import {
    HALL_LOOK_LIMITS,
    SEAT_LOOK_LIMITS,
    useLookControls,
} from '@/features/seat-view/scene/use-look-controls'
import type { SeatStatus } from '@/types/show'
import type { Seat, Theatre } from '@/types/theatre'
import { Canvas } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'

export interface SeatViewCanvasProps {
    theatre: Theatre
    movieTitle: string
    seatStatus: Record<string, SeatStatus>
    selectedIds: string[]
    previewSeat: Seat
    mode: 'seat' | 'hall'
}

const BACKGROUND = '#060405'

/**
 * The 3D cinema. Loaded only in the browser (see SeatViewPanel's dynamic import)
 * because WebGL does not exist on the server.
 */
export default function SeatViewCanvas({
    theatre,
    movieTitle,
    seatStatus,
    selectedIds,
    previewSeat,
    mode,
}: SeatViewCanvasProps) {
    const { look, containerRef, handlers, reset } = useLookControls(
        mode === 'seat' ? SEAT_LOOK_LIMITS : HALL_LOOK_LIMITS
    )

    // Face the screen again whenever a different seat or mode is chosen.
    useEffect(() => reset(), [previewSeat.id, mode, reset])

    const hall = useMemo(
        () => buildHallModel(theatre.layout, theatre.geometry, theatre.screen.widthM),
        [theatre.layout, theatre.geometry, theatre.screen.widthM]
    )
    const seatPosition = hall.seatPositions.get(previewSeat.id)!
    const screenCentreY = theatre.screen.bottomEdgeM + theatre.screen.heightM / 2

    return (
        <div
            ref={containerRef}
            {...handlers}
            className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
        >
            <Canvas
                dpr={[1, 2]}
                camera={{ fov: 60, near: 0.05, far: 300 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
            >
                <color attach="background" args={[BACKGROUND]} />
                <ambientLight intensity={0.35} color="#ffd9c2" />
                <hemisphereLight args={['#3a2a30', '#120c0d', 0.6]} />

                <HallRoom hall={hall} screenWidth={theatre.screen.widthM} />
                <CinemaScreen
                    screen={theatre.screen}
                    hall={hall}
                    movieTitle={movieTitle}
                />
                <SeatInstances
                    theatre={theatre}
                    hall={hall}
                    seatStatus={seatStatus}
                    selectedIds={selectedIds}
                    previewSeatId={previewSeat.id}
                    mode={mode}
                />
                {mode === 'hall' && <PreviewMarker position={seatPosition} />}

                <CameraRig
                    mode={mode}
                    hall={hall}
                    seat={seatPosition}
                    screenCentreY={screenCentreY}
                    look={look}
                />
            </Canvas>
        </div>
    )
}
