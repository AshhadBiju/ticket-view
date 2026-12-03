import { IconBase, type IconProps } from '@/components/icons/IconBase'

/** Placeholder. Replace the shapes inside <IconBase> with the real SVG. */
export function MonitorIcon(props: IconProps) {
    return (
        <IconBase {...props}>
            <rect x="3" y="4" width="18" height="12" rx="2" />
            <path d="M8 20h8M12 16v4" />
        </IconBase>
    )
}
