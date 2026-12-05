import { ChevronDownIcon } from '@/components/icons'
import { FieldShell } from '@/components/ui/form/FieldShell'
import { describedBy, inputClassName } from '@/components/ui/form/field-styles'
import { cn } from '@/lib/cn'
import { useId, type SelectHTMLAttributes } from 'react'

export interface SelectOption {
    value: string
    label: string
}

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: string
    hint?: string
    error?: string
    options: SelectOption[]
    /** Shown as a disabled first option when nothing is selected. */
    placeholder?: string
    containerClassName?: string
}

/** Native <select> (best on mobile) with our styling. For Formik use <FormikSelectField>. */
export function SelectField({
    id,
    label,
    hint,
    error,
    options,
    placeholder,
    required,
    className,
    containerClassName,
    ...selectProps
}: SelectFieldProps) {
    const generatedId = useId()
    const selectId = id ?? generatedId

    return (
        <FieldShell
            id={selectId}
            label={label}
            hint={hint}
            error={error}
            required={required}
            className={containerClassName}
        >
            <div className="relative">
                <select
                    id={selectId}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy(selectId, error, hint)}
                    className={inputClassName(
                        Boolean(error),
                        cn('appearance-none pr-10', className)
                    )}
                    {...selectProps}
                >
                    {placeholder && (
                        <option value="" disabled>
                            {placeholder}
                        </option>
                    )}
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
                <ChevronDownIcon
                    size={16}
                    className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-content-muted"
                />
            </div>
        </FieldShell>
    )
}
