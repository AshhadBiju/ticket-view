import type { ScreenFormat } from '@/types/theatre'

/**
 * Everything the UI needs to know about a screen format.
 * The real size of a screen comes from each theatre (`Screen.widthM` etc.), not from here.
 * This file only describes how a format looks and what it is designed for.
 */
export interface ScreenFormatInfo {
    /** Short name shown on badges. */
    label: string
    /** One line shown under the name. */
    tagline: string
    /** Longer explanation shown in the screen details card. */
    description: string
    /** Tailwind classes for the format badge. */
    badgeClassName: string
    /**
     * Horizontal viewing angle (degrees) the format is designed to fill.
     * Bigger immersive formats want the screen to fill more of your view.
     */
    idealViewingAngleDeg: number
    /** How the screen is drawn in the 3D view. */
    render: {
        /** LED screens emit light; projected screens are a bit dimmer and softer. */
        brightness: number
        /** ScreenX extends the picture onto both side walls. */
        hasSideScreens: boolean
        /** Colour of the masking frame around the picture. */
        frameColor: string
    }
}

export const SCREEN_FORMATS: Record<ScreenFormat, ScreenFormatInfo> = {
    FLAT: {
        label: 'Standard',
        tagline: 'Classic flat screen',
        description:
            'A regular flat projection screen with a 1.85:1 picture. Comfortable from most of the hall.',
        badgeClassName: 'bg-surface-muted text-content-muted ring-border',
        idealViewingAngleDeg: 38,
        render: { brightness: 0.85, hasSideScreens: false, frameColor: '#050505' },
    },
    SCOPE: {
        label: 'Scope',
        tagline: 'Widescreen 2.39:1',
        description:
            'A wide cinemascope screen, made for epic widescreen films. The middle rows give the best balance.',
        badgeClassName: 'bg-surface-muted text-content-muted ring-border',
        idealViewingAngleDeg: 42,
        render: { brightness: 0.85, hasSideScreens: false, frameColor: '#050505' },
    },
    IMAX: {
        label: 'IMAX',
        tagline: 'Floor to ceiling, curved',
        description:
            'A giant, slightly curved screen that fills your view top to bottom. Sitting further back still feels huge.',
        badgeClassName: 'bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300',
        idealViewingAngleDeg: 60,
        render: { brightness: 1, hasSideScreens: false, frameColor: '#020202' },
    },
    EPIQ: {
        label: 'EPIQ',
        tagline: 'Premium large format',
        description:
            'An extra large premium screen with a brighter laser picture and immersive sound.',
        badgeClassName:
            'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300',
        idealViewingAngleDeg: 52,
        render: { brightness: 0.95, hasSideScreens: false, frameColor: '#030303' },
    },
    DOLBY_CINEMA: {
        label: 'Dolby Cinema',
        tagline: 'HDR picture, deep blacks',
        description:
            'Dolby Vision laser projection with very deep blacks and Dolby Atmos sound.',
        badgeClassName:
            'bg-violet-500/15 text-violet-700 ring-violet-500/30 dark:text-violet-300',
        idealViewingAngleDeg: 48,
        render: { brightness: 0.95, hasSideScreens: false, frameColor: '#000000' },
    },
    SCREENX: {
        label: 'ScreenX',
        tagline: '270° panoramic',
        description:
            'The picture continues onto both side walls during key scenes. Centre seats away from the walls see it best.',
        badgeClassName:
            'bg-teal-500/15 text-teal-700 ring-teal-500/30 dark:text-teal-300',
        idealViewingAngleDeg: 45,
        render: { brightness: 0.85, hasSideScreens: true, frameColor: '#050505' },
    },
    LED: {
        label: 'LED',
        tagline: 'Direct-view LED screen',
        description:
            'No projector: the screen itself glows. Very bright and sharp, with true blacks, even from the sides.',
        badgeClassName:
            'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300',
        idealViewingAngleDeg: 40,
        render: { brightness: 1.15, hasSideScreens: false, frameColor: '#111111' },
    },
    FOUR_DX: {
        label: '4DX',
        tagline: 'Motion seats and effects',
        description:
            'Seats move with the action, with wind, water and scent effects. Not recommended for everyone.',
        badgeClassName:
            'bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300',
        idealViewingAngleDeg: 42,
        render: { brightness: 0.85, hasSideScreens: false, frameColor: '#050505' },
    },
}

export function getScreenFormat(format: ScreenFormat): ScreenFormatInfo {
    return SCREEN_FORMATS[format]
}

/** e.g. 21.5 x 15 -> "1.43:1" */
export function formatAspectRatio(widthM: number, heightM: number): string {
    return `${(widthM / heightM).toFixed(2)}:1`
}
