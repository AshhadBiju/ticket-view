import { ScreenFormatBadge } from '@/features/screen/ScreenFormatBadge'
import { formatAspectRatio, getScreenFormat } from '@/features/screen/screen-formats'
import { cn } from '@/lib/cn'
import type { Screen } from '@/types/theatre'

interface ScreenSpecsProps {
    screen: Screen
    className?: string
}

/** Real-world box the drawing represents, so every screen is drawn at the same scale. */
const DRAWING_WIDTH_M = 26
const DRAWING_HEIGHT_M = 17
const PERSON_HEIGHT_M = 1.75

/**
 * The screen drawn to scale next to a 1.75 m person, so "22 m IMAX" vs
 * "9 m standard" is obvious at a glance.
 */
function ScreenScaleDrawing({
    screen,
    hasSideScreens,
}: {
    screen: Screen
    hasSideScreens: boolean
}) {
    const floor = DRAWING_HEIGHT_M - 0.5
    const left = (DRAWING_WIDTH_M - screen.widthM) / 2
    const top = floor - screen.bottomEdgeM - screen.heightM

    return (
        <svg
            viewBox={`0 0 ${DRAWING_WIDTH_M} ${DRAWING_HEIGHT_M}`}
            className="h-28 w-full shrink-0 rounded-xl bg-surface-muted sm:w-52"
            role="img"
            aria-label={`Screen ${screen.widthM} by ${screen.heightM} metres, shown next to a person for scale`}
        >
            <line
                x1={0.5}
                x2={DRAWING_WIDTH_M - 0.5}
                y1={floor}
                y2={floor}
                className="stroke-border-strong"
                strokeWidth={0.12}
            />
            {hasSideScreens && (
                <g className="fill-content/20">
                    <rect
                        x={0.3}
                        y={top + 0.4}
                        width={0.5}
                        height={screen.heightM - 0.8}
                        rx={0.1}
                    />
                    <rect
                        x={DRAWING_WIDTH_M - 0.8}
                        y={top + 0.4}
                        width={0.5}
                        height={screen.heightM - 0.8}
                        rx={0.1}
                    />
                </g>
            )}
            <rect
                x={left}
                y={top}
                width={screen.widthM}
                height={screen.heightM}
                rx={0.2}
                className="fill-content/70"
            />
            {/* A person standing at the front, for scale. */}
            <g
                className="fill-accent"
                transform={`translate(${left - 1.2}, ${floor - PERSON_HEIGHT_M})`}
            >
                <circle cx={0.25} cy={0.22} r={0.22} />
                <rect
                    x={0.05}
                    y={0.48}
                    width={0.4}
                    height={PERSON_HEIGHT_M - 0.48}
                    rx={0.15}
                />
            </g>
        </svg>
    )
}

/** Card explaining the theatre's screen: format, real size and what it is like. */
export function ScreenSpecs({ screen, className }: ScreenSpecsProps) {
    const info = getScreenFormat(screen.format)

    const specs = [
        { label: 'Screen size', value: `${screen.widthM} × ${screen.heightM} m` },
        {
            label: 'Aspect ratio',
            value: formatAspectRatio(screen.widthM, screen.heightM),
        },
        { label: 'Shape', value: screen.curveDepthM > 0 ? 'Curved' : 'Flat' },
    ]

    return (
        <div
            className={cn(
                'flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center',
                className
            )}
        >
            <ScreenScaleDrawing
                screen={screen}
                hasSideScreens={info.render.hasSideScreens}
            />

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <ScreenFormatBadge format={screen.format} size="md" />
                    <span className="text-sm font-medium text-content">
                        {info.tagline}
                    </span>
                </div>
                <p className="mt-2 text-sm text-content-muted">{info.description}</p>
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                    {specs.map((spec) => (
                        <div key={spec.label}>
                            <dt className="text-[11px] font-medium tracking-wide text-content-subtle uppercase">
                                {spec.label}
                            </dt>
                            <dd className="text-sm font-medium text-content tabular-nums">
                                {spec.value}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    )
}
