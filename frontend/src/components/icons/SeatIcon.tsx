import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function SeatIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M6 11V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5" />
            <rect x="4" y="11" width="16" height="6" rx="2" />
            <path d="M7 17v3M17 17v3" />
        </IconBase>
    )
}
