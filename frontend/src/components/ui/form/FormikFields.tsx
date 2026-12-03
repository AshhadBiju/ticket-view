'use client'

import { SelectField, type SelectFieldProps } from '@/components/ui/form/SelectField'
import { TextField, type TextFieldProps } from '@/components/ui/form/TextField'
import { useField } from 'formik'

/**
 * Formik-connected versions of our fields. They read value, change handlers
 * and the error message from Formik by `name`, so forms stay short:
 *   <FormikTextField name="phone" label="Phone number" />
 * The error only shows after the user has left the field (touched).
 */

type FormikTextFieldProps = TextFieldProps & { name: string }

export function FormikTextField({ name, ...props }: FormikTextFieldProps) {
    const [field, meta] = useField(name)
    const error = meta.touched ? meta.error : undefined
    return <TextField {...field} {...props} id={props.id ?? name} error={error} />
}

type FormikSelectFieldProps = SelectFieldProps & { name: string }

export function FormikSelectField({ name, ...props }: FormikSelectFieldProps) {
    const [field, meta] = useField(name)
    const error = meta.touched ? meta.error : undefined
    return <SelectField {...field} {...props} id={props.id ?? name} error={error} />
}
