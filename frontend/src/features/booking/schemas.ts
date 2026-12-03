import { isValidPhone } from '@/lib/phone'
import * as yup from 'yup'

/** Same rules as the API, so most mistakes are caught before a request is sent. */
export const phoneField = yup
    .string()
    .trim()
    .required('Enter your mobile number.')
    .test('indian-mobile', 'Enter a valid 10 digit mobile number.', (value) =>
        value ? isValidPhone(value) : false
    )

export const customerDetailsSchema = yup.object({
    customerName: yup
        .string()
        .trim()
        .required('Enter your name.')
        .min(2, 'Name is too short.')
        .max(60, 'Name must be 60 characters or less.'),
    phone: phoneField,
})

export type CustomerDetails = yup.InferType<typeof customerDetailsSchema>

export const phoneLookupSchema = yup.object({ phone: phoneField })
