import {
    buttonClassName,
    type ButtonSize,
    type ButtonVariant,
} from '@/components/ui/Button'
import Link, { type LinkProps } from 'next/link'
import type { ReactNode } from 'react'

interface ButtonLinkProps extends LinkProps {
    variant?: ButtonVariant
    size?: ButtonSize
    fullWidth?: boolean
    className?: string
    leftIcon?: ReactNode
    rightIcon?: ReactNode
    children: ReactNode
}

/** A navigation link styled as a button. Use <Button> for actions, this for navigation. */
export function ButtonLink({
    variant,
    size,
    fullWidth,
    className,
    leftIcon,
    rightIcon,
    children,
    ...linkProps
}: ButtonLinkProps) {
    return (
        <Link
            {...linkProps}
            className={buttonClassName({ variant, size, fullWidth, className })}
        >
            {leftIcon}
            {children}
            {rightIcon}
        </Link>
    )
}
