import { ChevronDownIcon, InfoIcon } from '@/components/icons'
import { getScreenFormat } from '@/features/screen/screen-formats'
import { BEST_VIEW_SCORE } from '@/features/seat-view/lib/viewing-metrics'
import type { ScreenFormat } from '@/types/theatre'

/** "How is this worked out?" disclosure under the seat view stats. */
export function ScoreExplanation({ format }: { format: ScreenFormat }) {
    const info = getScreenFormat(format)

    return (
        <details className="group text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-content-muted select-none hover:text-content">
                <InfoIcon size={15} />
                How is this worked out?
                <ChevronDownIcon
                    size={15}
                    className="transition-transform group-open:rotate-180"
                />
            </summary>
            <div className="mt-3 flex flex-col gap-2 leading-relaxed text-content-muted">
                <p>
                    We place you at seated eye height in this exact seat, using this
                    theatre&apos;s real screen size, row spacing and step height. The
                    score starts at 100 and drops for:
                </p>
                <ul className="list-disc space-y-1 pl-5">
                    <li>
                        <strong className="font-medium text-content">
                            Screen size in view
                        </strong>{' '}
                        too far from the ideal. {info.label} screens are designed to fill
                        about {info.idealViewingAngleDeg}° of your view (cinema standards
                        recommend 36° to 40° for regular screens, more for IMAX).
                    </li>
                    <li>
                        <strong className="font-medium text-content">Off-centre</strong>:
                        how far you have to turn to face the middle of the screen.
                    </li>
                    <li>
                        <strong className="font-medium text-content">Looking up</strong>{' '}
                        more than about 12°, which strains your neck in front rows.
                    </li>
                </ul>
                <p>
                    Seats scoring {BEST_VIEW_SCORE} or more are marked as the best view
                    zone. The 3D view is a guide; real halls differ in small details.
                </p>
            </div>
        </details>
    )
}
