import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function GlassesIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <circle cx="6.5" cy="14" r="3.5" />
            <circle cx="17.5" cy="14" r="3.5" />
            <path d="M10 14h4M3 14l1.5-6M21 14l-1.5-6" />
        </IconBase>
    )
}
