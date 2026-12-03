import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function MenuIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M4 7h16M4 12h16M4 17h16" />
        </IconBase>
    )
}
