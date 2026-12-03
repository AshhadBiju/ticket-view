import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function PlusIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M12 5v14M5 12h14" />
        </IconBase>
    )
}
