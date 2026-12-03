import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function AlertIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M12 3 2 20h20Z" />
            <path d="M12 10v4M12 17h.01" />
        </IconBase>
    )
}
