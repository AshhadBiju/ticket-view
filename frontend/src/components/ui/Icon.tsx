import { cn } from '@/lib/cn'
import { useState } from 'react'

/** "seat" -> the bundled URL of src/assets/images/icons/seat.svg */
const getIconPath = (iconName: string) =>
    new URL(`../../assets/images/icons/${iconName}.svg`, import.meta.url).href

/** Shown when neither `src` nor `fallback` can be loaded. */
const globalFallback = new URL('../../assets/images/icons/fallback.svg', import.meta.url)
    .href

/** Base64 images (`data:image/...`) are used as they are, not looked up by name. */
const toIconUrl = (source: string) =>
    source.startsWith('data:image/') ? source : getIconPath(source)

interface IconProps {
    /** File name in src/assets/images/icons without ".svg" (e.g. "seat"), or a base64 image. */
    src?: string
    /** Used when `src` is missing or fails to load. Same format as `src`. */
    fallback?: string
    className?: string
    width?: number
    height?: number
    /** Tooltip and alt text. */
    title?: string
}

/**
 * Shows an SVG from src/assets/images/icons.
 *
 *   <Icon src="seat" />
 *   <Icon src="imax" fallback="screen" className="size-5" title="IMAX" />
 *
 * Tries `src`, then `fallback`, then the global fallback icon.
 */
export function Icon({ src, fallback, className, width, height, title }: IconProps) {
    // Sources that failed to load. A list (not a flag) so a new `src` is tried
    // again automatically, without an effect to reset anything.
    const [failedSources, setFailedSources] = useState<string[]>([])

    const candidates = [src, fallback]
        .filter((source): source is string => Boolean(source))
        .map(toIconUrl)
    const currentSource =
        candidates.find((source) => !failedSources.includes(source)) ?? globalFallback

    const handleError = () => {
        // The global fallback is the last resort, so never retry it (avoids a loop).
        if (currentSource === globalFallback) return
        setFailedSources((failed) => [...failed, currentSource])
    }

    return (
        <img
            src={currentSource}
            onError={handleError}
            className={cn('inline-block size-6', className)}
            width={width}
            height={height}
            alt={title || src || 'icon'}
            title={title}
        />
    )
}
