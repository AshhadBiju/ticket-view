import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function CubeIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z" />
            <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
        </IconBase>
    )
}
