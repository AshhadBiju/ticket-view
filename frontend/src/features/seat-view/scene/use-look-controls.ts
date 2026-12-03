import {
    useCallback,
    useEffect,
    useRef,
    type PointerEvent as ReactPointerEvent,
} from 'react'

/**
 * How far the user has dragged / zoomed. Stored in a ref (not state) because it
 * changes on every pointer move and is read every frame by <CameraRig>;
 * re-rendering React for that would be wasteful.
 */
export interface LookState {
    /** Radians added to the default look direction (left/right). */
    yaw: number
    /** Radians added to the default look direction (up/down). */
    pitch: number
    /** 1 = default. Higher = zoomed in. */
    zoom: number
}

/** How far the user may drag, in radians. */
export interface LookLimits {
    maxYaw: number
    minPitch: number
    maxPitch: number
}

/** Seat mode: turn your head, but not all the way round. */
export const SEAT_LOOK_LIMITS: LookLimits = { maxYaw: 1.4, minPitch: -0.7, maxPitch: 0.7 }
/** Hall mode: orbit freely around the hall, within a sensible height range. */
export const HALL_LOOK_LIMITS: LookLimits = {
    maxYaw: Infinity,
    minPitch: -0.45,
    maxPitch: 0.6,
}

const DRAG_SPEED = 0.005
const WHEEL_SPEED = 0.0015
const MIN_ZOOM = 0.7
const MAX_ZOOM = 2.2

const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value))
const clampZoom = (zoom: number) => clamp(zoom, MIN_ZOOM, MAX_ZOOM)

/** Drag to look around, scroll or pinch to zoom. Works with mouse, touch and pen. */
export function useLookControls(limits: LookLimits) {
    const look = useRef<LookState>({ yaw: 0, pitch: 0, zoom: 1 })
    const pointers = useRef(new Map<number, { x: number; y: number }>())
    const pinchDistance = useRef<number | null>(null)
    const limitsRef = useRef(limits)

    useEffect(() => {
        limitsRef.current = limits
    }, [limits])

    // Wheel must be a non-passive native listener, or the page scrolls while zooming.
    const containerRef = useCallback((element: HTMLDivElement | null) => {
        if (!element) return
        const handleWheel = (event: WheelEvent) => {
            event.preventDefault()
            look.current.zoom = clampZoom(
                look.current.zoom * (1 - event.deltaY * WHEEL_SPEED)
            )
        }
        element.addEventListener('wheel', handleWheel, { passive: false })
        return () => element.removeEventListener('wheel', handleWheel)
    }, [])

    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    }

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        const previous = pointers.current.get(event.pointerId)
        if (!previous) return
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

        if (pointers.current.size === 1) {
            const { maxYaw, minPitch, maxPitch } = limitsRef.current
            look.current.yaw = clamp(
                look.current.yaw - (event.clientX - previous.x) * DRAG_SPEED,
                -maxYaw,
                maxYaw
            )
            look.current.pitch = clamp(
                look.current.pitch + (event.clientY - previous.y) * DRAG_SPEED,
                minPitch,
                maxPitch
            )
            return
        }

        // Two fingers: pinch to zoom.
        const [a, b] = [...pointers.current.values()]
        const distance = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinchDistance.current) {
            look.current.zoom = clampZoom(
                look.current.zoom * (distance / pinchDistance.current)
            )
        }
        pinchDistance.current = distance
    }

    const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
        pointers.current.delete(event.pointerId)
        if (pointers.current.size < 2) pinchDistance.current = null
    }

    const reset = useCallback(() => {
        look.current = { yaw: 0, pitch: 0, zoom: 1 }
    }, [])

    return {
        look,
        containerRef,
        reset,
        handlers: {
            onPointerDown,
            onPointerMove,
            onPointerUp: onPointerEnd,
            onPointerCancel: onPointerEnd,
        },
    }
}
