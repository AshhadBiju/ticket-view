import { ArrowRightIcon, MapPinIcon, SeatIcon } from '@/components/icons'
import { ScreenFormatBadge } from '@/features/screen/ScreenFormatBadge'
import { getScreenFormat } from '@/features/screen/screen-formats'
import type { TheatreSummary } from '@/types/theatre'
import { Link } from 'react-router'

export function TheatreCard({ theatre }: { theatre: TheatreSummary }) {
    const format = getScreenFormat(theatre.screen.format)

    return (
        <Link
            to={`/theatres/${theatre.id}`}
            className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-card transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-border-strong"
        >
            <div className="flex items-start justify-between gap-3">
                <ScreenFormatBadge format={theatre.screen.format} />
                <span className="text-xs text-content-subtle tabular-nums">
                    {theatre.screen.widthM} × {theatre.screen.heightM} m
                </span>
            </div>

            <h2 className="mt-4 text-lg font-semibold tracking-tight text-content">
                {theatre.name}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-content-muted">
                <MapPinIcon size={15} className="shrink-0" />
                <span className="truncate">
                    {theatre.address}, {theatre.city}
                </span>
            </p>

            <p className="mt-3 line-clamp-2 text-sm text-content-muted">
                {format.tagline}
            </p>

            <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-sm">
                <span className="flex items-center gap-1.5 text-content-muted">
                    <SeatIcon size={16} />
                    {theatre.totalSeats} seats
                </span>
                <span className="flex items-center gap-1 font-medium text-accent">
                    View shows
                    <ArrowRightIcon
                        size={16}
                        className="transition-transform group-hover:translate-x-0.5"
                    />
                </span>
            </div>
        </Link>
    )
}
