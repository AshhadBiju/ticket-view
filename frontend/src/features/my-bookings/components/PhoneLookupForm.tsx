'use client'

import { SearchIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { FormikTextField } from '@/components/ui/form/FormikFields'
import { phoneLookupSchema } from '@/features/booking/schemas'
import { Form, Formik } from 'formik'

interface PhoneLookupFormProps {
    initialPhone: string
    isSearching: boolean
    onSearch: (phone: string) => void
}

export function PhoneLookupForm({
    initialPhone,
    isSearching,
    onSearch,
}: PhoneLookupFormProps) {
    return (
        <Formik
            initialValues={{ phone: initialPhone }}
            validationSchema={phoneLookupSchema}
            onSubmit={(values) => onSearch(values.phone)}
        >
            <Form noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <FormikTextField
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    aria-label="Mobile number"
                    placeholder="Mobile number used for booking"
                    leading="+91"
                    containerClassName="flex-1"
                />
                <Button
                    type="submit"
                    size="lg"
                    isLoading={isSearching}
                    leftIcon={<SearchIcon size={18} />}
                    className="h-11"
                >
                    Find bookings
                </Button>
            </Form>
        </Formik>
    )
}
