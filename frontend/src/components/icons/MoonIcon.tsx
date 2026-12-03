import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function MoonIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </IconBase>
    )
}
