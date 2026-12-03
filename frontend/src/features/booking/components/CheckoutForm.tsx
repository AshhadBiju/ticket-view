'use client'

import { TicketIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { FormikTextField } from '@/components/ui/form/FormikFields'
import { customerDetailsSchema, type CustomerDetails } from '@/features/booking/schemas'
import { formatCurrency } from '@/lib/format'
import { Form, Formik, type FormikHelpers } from 'formik'

interface CheckoutFormProps {
    total: number
    isDisabled: boolean
    onSubmit: (
        values: CustomerDetails,
        helpers: FormikHelpers<CustomerDetails>
    ) => Promise<void>
}

const INITIAL_VALUES: CustomerDetails = { customerName: '', phone: '' }

export function CheckoutForm({ total, isDisabled, onSubmit }: CheckoutFormProps) {
    return (
        <Formik
            initialValues={INITIAL_VALUES}
            validationSchema={customerDetailsSchema}
            onSubmit={onSubmit}
        >
            {({ isSubmitting }) => (
                <Form noValidate className="flex flex-col gap-4">
                    <FormikTextField
                        name="customerName"
                        label="Full name"
                        placeholder="Your name"
                        autoComplete="name"
                        required
                        disabled={isDisabled}
                    />
                    <FormikTextField
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        label="Mobile number"
                        placeholder="98765 43210"
                        autoComplete="tel-national"
                        hint="Used to find or cancel your booking later."
                        leading="+91"
                        required
                        disabled={isDisabled}
                    />
                    <Button
                        type="submit"
                        size="lg"
                        fullWidth
                        isLoading={isSubmitting}
                        disabled={isDisabled}
                        leftIcon={<TicketIcon size={18} />}
                        className="mt-2"
                    >
                        Confirm booking · {formatCurrency(total)}
                    </Button>
                    <p className="text-center text-xs text-content-subtle">
                        No payment is taken in this demo. Confirming books the seats.
                    </p>
                </Form>
            )}
        </Formik>
    )
}
