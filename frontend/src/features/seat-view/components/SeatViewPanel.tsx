import { CubeIcon, ExpandIcon, EyeIcon } from '@/components/icons'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { IconButton } from '@/components/ui/IconButton'
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl'
import { Spinner } from '@/components/ui/Spinner'
import { ScreenFormatBadge } from '@/features/screen/ScreenFormatBadge'
import { ScoreExplanation } from '@/features/seat-view/components/ScoreExplanation'
import { ViewScoreRing } from '@/features/seat-view/components/ViewScoreRing'
import type { ViewingMetrics } from '@/features/seat-view/lib/viewing-metrics'
import { formatCurrency } from '@/lib/format'
import type { SeatStatus } from '@/types/show'
import type { Seat, Theatre } from '@/types/theatre'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'

// three.js is a large bundle, so the 3D canvas is downloaded only when this panel appears.
const SeatViewCanvas = lazy(() => import('@/features/seat-view/scene/SeatViewCanvas'))

type ViewMode = 'seat' | 'hall'

const MODE_OPTIONS: SegmentOption<ViewMode>[] = [
    { value: 'seat', label: 'Seat', icon: <EyeIcon size={14} /> },
    { value: 'hall', label: 'Hall', icon: <CubeIcon size={14} /> },
]

interface SeatViewPanelProps {
    theatre: Theatre
    movieTitle: string
    seatStatus: Record<string, SeatStatus>
    selectedIds: string[]
    previewSeat: Seat | undefined
    metrics: ViewingMetrics | null
    bestSeat: Seat | undefined
    onPreviewSeat: (seat: Seat) => void
}

/** "View from your seat": the 3D preview plus the numbers behind the score. */
export function SeatViewPanel({
    theatre,
    movieTitle,
    seatStatus,
    selectedIds,
    previewSeat,
    metrics,
    bestSeat,
    onPreviewSeat,
}: SeatViewPanelProps) {
    const [mode, setMode] = useState<ViewMode>('seat')
    const viewerRef = useRef<HTMLDivElement>(null)
    const isFullscreen = useIsFullscreen()

    const toggleFullscreen = () => {
        if (document.fullscreenElement) document.exitFullscreen()
        else viewerRef.current?.requestFullscreen?.()
    }

    if (!previewSeat || !metrics) return null

    const tier = theatre.layout.tiers.find((item) => item.id === previewSeat.tierId)!
    const { screen } = theatre

    return (
        <section
            aria-label="View from your seat"
            className="overflow-hidden rounded-3xl border border-border bg-surface"
        >
            <div
                ref={viewerRef}
                className={
                    isFullscreen
                        ? 'relative h-full w-full bg-black'
                        : 'relative aspect-[4/3] w-full bg-black sm:aspect-[16/10] lg:aspect-[4/3]'
                }
            >
                <ErrorBoundary
                    fallback={
                        <CanvasMessage>
                            3D preview is not available on this device. The score below
                            still applies.
                        </CanvasMessage>
                    }
                >
                    <Suspense
                        fallback={
                            <CanvasMessage>
                                <Spinner className="size-5" />
                            </CanvasMessage>
                        }
                    >
                        <SeatViewCanvas
                            theatre={theatre}
                            movieTitle={movieTitle}
                            seatStatus={seatStatus}
                            selectedIds={selectedIds}
                            previewSeat={previewSeat}
                            mode={mode}
                        />
                    </Suspense>
                </ErrorBoundary>

                {/* Overlays. pointer-events-none so dragging still reaches the canvas. */}
                <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                    <div className="pointer-events-auto" data-theme="dark">
                        <SegmentedControl
                            label="Preview mode"
                            size="sm"
                            options={MODE_OPTIONS}
                            value={mode}
                            onChange={setMode}
                            className="bg-black/50 backdrop-blur"
                        />
                    </div>
                    <div className="flex items-center gap-2 rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white/80 backdrop-blur">
                        <ScreenFormatBadge format={screen.format} />
                        <span className="tabular-nums">
                            {screen.widthM} × {screen.heightM} m
                        </span>
                    </div>
                </div>

                <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[11px] text-white/70">
                    {mode === 'seat'
                        ? `Your view from ${previewSeat.label} · drag to look around`
                        : `${previewSeat.label} highlighted · drag to rotate`}
                </p>

                <IconButton
                    label={isFullscreen ? 'Exit full screen' : 'Full screen'}
                    size="sm"
                    icon={<ExpandIcon size={16} />}
                    onClick={toggleFullscreen}
                    className="absolute right-3 bottom-3 bg-black/50 text-white/80 backdrop-blur hover:bg-black/70 hover:text-white"
                />
            </div>

            <div className="flex flex-col gap-4 p-5">
                <div className="flex items-center gap-4">
                    <ViewScoreRing score={metrics.score} />
                    <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium tracking-wide text-content-subtle uppercase">
                            {selectedIds.includes(previewSeat.id)
                                ? 'Your seat'
                                : 'Previewing'}
                        </p>
                        <p className="text-xl font-semibold text-content">
                            {previewSeat.label}
                        </p>
                        <p className="text-xs whitespace-nowrap text-content-muted">
                            {tier.name} · {formatCurrency(tier.price)}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm font-semibold text-content">
                            {metrics.verdict.title}
                        </p>
                        <p className="text-xs text-content-muted">
                            {metrics.verdict.description}
                        </p>
                    </div>
                </div>

                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Stat
                        label="To screen"
                        value={`≈${metrics.distanceM.toFixed(0)} m`}
                    />
                    <Stat
                        label="Fills view"
                        value={`${metrics.viewingAngleDeg.toFixed(0)}°`}
                    />
                    <Stat
                        label="Off-centre"
                        value={`${metrics.offCentreDeg.toFixed(0)}°`}
                    />
                    <Stat
                        label={metrics.lookUpDeg >= 0 ? 'Look up' : 'Look down'}
                        value={`${Math.abs(metrics.lookUpDeg).toFixed(0)}°`}
                    />
                </dl>

                {bestSeat && bestSeat.id !== previewSeat.id && (
                    <button
                        type="button"
                        onClick={() => onPreviewSeat(bestSeat)}
                        className="rounded-xl border border-dashed border-seat-best-zone/50 bg-seat-best-zone/10 px-3 py-2 text-left text-sm text-content transition-colors hover:bg-seat-best-zone/20"
                    >
                        Best available seat: <strong>{bestSeat.label}</strong>. Preview it
                        →
                    </button>
                )}

                <ScoreExplanation format={screen.format} />
            </div>
        </section>
    )
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-xl bg-surface-muted px-3 py-2.5 text-center">
            <dt className="text-[10px] font-medium tracking-wide text-content-subtle uppercase">
                {label}
            </dt>
            <dd className="text-base font-semibold text-content tabular-nums">{value}</dd>
        </div>
    )
}

function CanvasMessage({ children }: { children: React.ReactNode }) {
    return (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/70">
            {children}
        </div>
    )
}

/** True while the browser is in full screen mode. */
function useIsFullscreen() {
    const [isFullscreen, setIsFullscreen] = useState(false)
    useEffect(() => {
        const handleChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
        document.addEventListener('fullscreenchange', handleChange)
        return () => document.removeEventListener('fullscreenchange', handleChange)
    }, [])
    return isFullscreen
}
