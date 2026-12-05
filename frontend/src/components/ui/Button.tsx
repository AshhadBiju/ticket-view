import { buttonClassName, type ButtonStyleOptions } from '@/components/ui/button-styles'
import { Spinner } from '@/components/ui/Spinner'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps
    extends
        ButtonHTMLAttributes<HTMLButtonElement>,
        Omit<ButtonStyleOptions, 'className'> {
    /** Shows a spinner and blocks clicks while an action runs. */
    isLoading?: boolean
    leftIcon?: ReactNode
    rightIcon?: ReactNode
    ref?: React.Ref<HTMLButtonElement>
}

export function Button({
    variant,
    size,
    fullWidth,
    isLoading = false,
    leftIcon,
    rightIcon,
    className,
    disabled,
    type = 'button',
    children,
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || isLoading}
            aria-busy={isLoading || undefined}
            className={buttonClassName({ variant, size, fullWidth, className })}
            {...props}
        >
            {isLoading ? <Spinner label="Please wait" /> : leftIcon}
            {children}
            {!isLoading && rightIcon}
        </button>
    )
}
