import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function TicketIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2Z" />
            <path d="M13 6v12" strokeDasharray="2 2" />
        </IconBase>
    )
}
