import { getScreenFormat } from '@/features/screen/screen-formats'
import type { HallModel } from '@/features/seat-view/lib/hall-geometry'
import { createScreenTexture } from '@/features/seat-view/scene/screen-texture'
import type { Screen } from '@/types/theatre'
import { useEffect, useMemo } from 'react'
import { AdditiveBlending, DoubleSide, PlaneGeometry, Quaternion, Vector3 } from 'three'

interface CinemaScreenProps {
    screen: Screen
    hall: HallModel
    movieTitle: string
}

/** Plane of the screen's real size, bent forward at the edges for curved screens. */
function createScreenGeometry(width: number, height: number, curveDepth: number) {
    const geometry = new PlaneGeometry(width, height, 48, 1)
    if (curveDepth > 0) {
        const positions = geometry.attributes.position
        for (let index = 0; index < positions.count; index++) {
            const x = positions.getX(index)
            // Centre stays at z=0, edges come towards the audience by curveDepth.
            positions.setZ(index, curveDepth * (x / (width / 2)) ** 2)
        }
        geometry.computeVertexNormals()
    }
    return geometry
}

/**
 * The screen, drawn at the theatre's exact size and height. Format specific:
 * LED glows brighter, projected formats get a faint projector beam, and
 * ScreenX extends the picture onto both side walls.
 */
export function CinemaScreen({ screen, hall, movieTitle }: CinemaScreenProps) {
    const format = getScreenFormat(screen.format)
    const centreY = screen.bottomEdgeM + screen.heightM / 2
    const isProjected = screen.format !== 'LED'

    const texture = useMemo(
        () =>
            createScreenTexture(
                movieTitle,
                screen.widthM / screen.heightM,
                getComputedStyle(document.body).fontFamily
            ),
        [movieTitle, screen.widthM, screen.heightM]
    )
    const geometry = useMemo(
        () => createScreenGeometry(screen.widthM, screen.heightM, screen.curveDepthM),
        [screen.widthM, screen.heightM, screen.curveDepthM]
    )

    // Free GPU memory when the movie or screen changes.
    useEffect(() => () => texture.dispose(), [texture])
    useEffect(() => () => geometry.dispose(), [geometry])

    const frameMargin = 0.35
    const brightness = format.render.brightness

    return (
        <group>
            {/* Black masking frame */}
            <mesh position={[0, centreY, -0.06]}>
                <planeGeometry
                    args={[
                        screen.widthM + frameMargin * 2,
                        screen.heightM + frameMargin * 2,
                    ]}
                />
                <meshBasicMaterial color={format.render.frameColor} />
            </mesh>

            {/* The picture */}
            <mesh geometry={geometry} position={[0, centreY, 0]}>
                <meshBasicMaterial
                    map={texture}
                    color={[brightness, brightness, brightness]}
                    toneMapped={false}
                />
            </mesh>

            {/* Soft light spilling from the screen onto the audience. Bigger screens
                light the room more, capped so front rows are not washed out. */}
            <pointLight
                position={[0, centreY, Math.max(3, screen.widthM * 0.4)]}
                intensity={
                    Math.min(60, screen.widthM * screen.heightM * 0.5) * brightness
                }
                distance={hall.depth * 2}
                decay={1.4}
                color="#cfd6ff"
            />

            {format.render.hasSideScreens && (
                <SideScreens
                    hall={hall}
                    centreY={centreY}
                    height={screen.heightM}
                    texture={texture}
                />
            )}

            {isProjected && (
                <ProjectorBeam
                    hall={hall}
                    screenCentreY={centreY}
                    width={screen.widthM}
                />
            )}
        </group>
    )
}

/** ScreenX: the image continues on panels along both side walls. */
function SideScreens({
    hall,
    centreY,
    height,
    texture,
}: {
    hall: HallModel
    centreY: number
    height: number
    texture: ReturnType<typeof createScreenTexture>
}) {
    const length = hall.depth * 0.6
    return (
        <>
            {[-1, 1].map((side) => (
                <mesh
                    key={side}
                    position={[side * (hall.width / 2 - 0.03), centreY, length / 2 + 0.5]}
                    rotation-y={-side * (Math.PI / 2)}
                >
                    <planeGeometry args={[length, height * 0.9]} />
                    <meshBasicMaterial
                        map={texture}
                        color={[0.45, 0.45, 0.45]}
                        toneMapped={false}
                        side={DoubleSide}
                    />
                </mesh>
            ))}
        </>
    )
}

/** A very faint cone of light from the projection booth to the screen. */
function ProjectorBeam({
    hall,
    screenCentreY,
    width,
}: {
    hall: HallModel
    screenCentreY: number
    width: number
}) {
    const { position, quaternion, length } = useMemo(() => {
        const booth = new Vector3(0, hall.backFloorY + 2.6, hall.depth - 0.2)
        const direction = new Vector3(0, screenCentreY, 0).sub(booth)
        return {
            length: direction.length(),
            position: booth.clone().add(direction.clone().multiplyScalar(0.5)),
            // Cylinders point along +Y; rotate so the narrow end faces the booth.
            quaternion: new Quaternion().setFromUnitVectors(
                new Vector3(0, -1, 0),
                direction.clone().normalize()
            ),
        }
    }, [hall.backFloorY, hall.depth, screenCentreY])

    return (
        <mesh position={position} quaternion={quaternion}>
            <cylinderGeometry args={[0.15, width * 0.45, length, 24, 1, true]} />
            <meshBasicMaterial
                color="#9fb4ff"
                transparent
                opacity={0.035}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
            />
        </mesh>
    )
}
