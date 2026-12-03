import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function EyeIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
        </IconBase>
    )
}
