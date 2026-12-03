import { getScreenFormat } from '@/features/screen/screen-formats'
import type { SeatPosition } from '@/features/seat-view/lib/hall-geometry'
import type { Screen } from '@/types/theatre'

/**
 * How good is the view from a seat?
 *
 * We compare three angles against what cinema standards (SMPTE / THX) recommend:
 *  1. Viewing angle: how much of your horizontal view the screen fills.
 *     Each format has its own ideal (IMAX wants more than a standard screen).
 *  2. Off-centre angle: how far you have to look sideways to face the screen.
 *  3. Look-up angle: how far you tilt your head up to the screen centre (neck strain).
 *
 * The score starts at 100 and loses points for being away from the ideal in each.
 */

export interface ViewingMetrics {
    /** Straight-line distance from your eyes to the screen centre, in metres. */
    distanceM: number
    /** Horizontal angle the screen covers in your view, in degrees. */
    viewingAngleDeg: number
    /** Sideways angle between looking straight ahead and the screen centre. */
    offCentreDeg: number
    /** Angle you look up (positive) or down (negative) to the screen centre. */
    lookUpDeg: number
    /** 0 to 100. */
    score: number
    verdict: ViewVerdict
}

export interface ViewVerdict {
    title: string
    description: string
}

/** Seats at or above this score are marked as the "best view zone". */
export const BEST_VIEW_SCORE = 80

/** Points lost per degree away from the ideal. Tune these to change the scoring. */
const PENALTY = {
    /**
     * Viewing angles within this range around the ideal cost nothing: people are
     * comfortable a little closer or further than the "perfect" spot.
     */
    comfortableBelowIdealDeg: 6,
    comfortableAboveIdealDeg: 12,
    /** Screen fills MORE than comfortable: you have to move your eyes and head a lot. */
    tooCloseDegree: 1.1,
    /** Screen fills LESS than comfortable: it feels small and less immersive. */
    tooFarDegree: 1.4,
    /** Sitting slightly off-centre is fine; the penalty starts after this angle. */
    comfortableOffCentreDeg: 3,
    offCentreDegree: 1.3,
    /** Looking up a little is natural; strain starts after this many degrees. */
    comfortableLookUpDeg: 12,
    lookUpDegree: 1.6,
}

const toDegrees = (radians: number) => (radians * 180) / Math.PI

export function getViewingMetrics(
    position: SeatPosition,
    screen: Screen
): ViewingMetrics {
    const halfWidth = screen.widthM / 2
    const screenCentreY = screen.bottomEdgeM + screen.heightM / 2
    // A curved screen wraps towards the viewer, so its edges are slightly closer.
    const depth = Math.max(0.5, position.z - screen.curveDepthM / 2)

    const viewingAngleDeg = toDegrees(
        Math.atan((halfWidth - position.x) / depth) +
            Math.atan((halfWidth + position.x) / depth)
    )
    const offCentreDeg = toDegrees(Math.atan(Math.abs(position.x) / position.z))
    const lookUpDeg = toDegrees(Math.atan((screenCentreY - position.eyeY) / position.z))
    const distanceM = Math.hypot(position.x, position.z, screenCentreY - position.eyeY)

    const idealAngle = getScreenFormat(screen.format).idealViewingAngleDeg
    const angleDifference = viewingAngleDeg - idealAngle
    const anglePenalty =
        angleDifference > 0
            ? Math.max(0, angleDifference - PENALTY.comfortableAboveIdealDeg) *
              PENALTY.tooCloseDegree
            : Math.max(0, -angleDifference - PENALTY.comfortableBelowIdealDeg) *
              PENALTY.tooFarDegree
    const offCentrePenalty =
        Math.max(0, offCentreDeg - PENALTY.comfortableOffCentreDeg) *
        PENALTY.offCentreDegree
    const lookUpPenalty =
        Math.max(0, lookUpDeg - PENALTY.comfortableLookUpDeg) * PENALTY.lookUpDegree

    const score = Math.round(
        Math.min(100, Math.max(0, 100 - anglePenalty - offCentrePenalty - lookUpPenalty))
    )

    return {
        distanceM,
        viewingAngleDeg,
        offCentreDeg,
        lookUpDeg,
        score,
        verdict: getVerdict(score, angleDifference),
    }
}

function getVerdict(score: number, angleDifference: number): ViewVerdict {
    if (score >= 90) {
        return { title: 'Perfect view', description: 'The sweet spot of this hall.' }
    }
    if (score >= BEST_VIEW_SCORE) {
        return { title: 'Great view', description: 'Immersive and comfortable.' }
    }
    if (score >= 60) {
        return { title: 'Good view', description: 'Comfortable view.' }
    }
    if (score >= 40) {
        return {
            title: 'Okay view',
            description:
                angleDifference > 0
                    ? 'Quite close, you may need to move your head.'
                    : 'A bit far or to the side.',
        }
    }
    return {
        title: 'Limited view',
        description:
            angleDifference > 0
                ? 'Very close to the screen, expect neck strain.'
                : 'Far or steep angle to the screen.',
    }
}
