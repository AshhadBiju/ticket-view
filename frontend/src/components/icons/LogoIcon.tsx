import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function LogoIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <rect x="3" y="6" width="18" height="12" rx="3" />
            <path d="M8 6v12M16 6v12" />
        </IconBase>
    )
}
