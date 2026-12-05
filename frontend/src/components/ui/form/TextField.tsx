import { FieldShell } from '@/components/ui/form/FieldShell'
import { describedBy, inputClassName } from '@/components/ui/form/field-styles'
import { cn } from '@/lib/cn'
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string
    hint?: string
    error?: string
    /** Content shown inside the input on the left, e.g. an icon or "+91". */
    leading?: ReactNode
    containerClassName?: string
}

/** Plain controlled input. For Formik forms use <FormikTextField>. */
export function TextField({
    id,
    label,
    hint,
    error,
    leading,
    required,
    className,
    containerClassName,
    ...inputProps
}: TextFieldProps) {
    const generatedId = useId()
    const inputId = id ?? generatedId

    return (
        <FieldShell
            id={inputId}
            label={label}
            hint={hint}
            error={error}
            required={required}
            className={containerClassName}
        >
            <div className="relative">
                {leading && (
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-content-muted">
                        {leading}
                    </span>
                )}
                <input
                    id={inputId}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy(inputId, error, hint)}
                    className={inputClassName(
                        Boolean(error),
                        cn(leading && 'pl-11', className)
                    )}
                    {...inputProps}
                />
            </div>
        </FieldShell>
    )
}
