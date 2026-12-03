import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function ArrowRightIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M5 12h14M13 6l6 6-6 6" />
        </IconBase>
    )
}
