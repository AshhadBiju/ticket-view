import {
    buttonClassName,
    type ButtonSize,
    type ButtonVariant,
} from '@/components/ui/button-styles'
import type { ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'

interface ButtonLinkProps extends Omit<LinkProps, 'className' | 'children'> {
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
