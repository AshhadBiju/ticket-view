'use client'

import { PlusIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { FormikSelectField, FormikTextField } from '@/components/ui/form/FormikFields'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { GLASSES_FEE_PER_SEAT } from '@/config/site'
import { useCreateShow } from '@/features/admin/api'
import {
    CERTIFICATES,
    createShowSchema,
    LANGUAGES,
    toCreateShowRequest,
    toFormErrors,
    type CreateShowFormValues,
} from '@/features/admin/schemas'
import { isApiError, getErrorMessage } from '@/lib/api/api-error'
import { formatCurrency, formatShowDateTime } from '@/lib/format'
import { useToast } from '@/providers/ToastProvider'
import type { ShowWithTheatre } from '@/types/show'
import type { TheatreSummary } from '@/types/theatre'
import { Form, Formik, type FormikHelpers } from 'formik'

interface CreateShowFormProps {
    theatres: TheatreSummary[]
    todayKey: string
    onCreated: (show: ShowWithTheatre) => void
}

const GLASSES_FEE_NOTE = `3D shows add ${formatCurrency(GLASSES_FEE_PER_SEAT)} per seat for glasses.`

export function CreateShowForm({ theatres, todayKey, onCreated }: CreateShowFormProps) {
    const toast = useToast()
    const createShow = useCreateShow()

    const initialValues: CreateShowFormValues = {
        theatreId: theatres[0]?.id ?? '',
        movieTitle: '',
        language: 'English',
        certificate: 'UA',
        durationMinutes: 150,
        projection: '2D',
        date: todayKey,
        startTime: '',
    }

    const handleSubmit = async (
        values: CreateShowFormValues,
        { setErrors, resetForm }: FormikHelpers<CreateShowFormValues>
    ) => {
        try {
            const show = await createShow.mutateAsync(toCreateShowRequest(values))
            toast.success({
                title: 'Show created',
                description: `${show.movie.title} · ${formatShowDateTime(show.startsAt)} at ${show.theatre.name}`,
            })
            // Keep theatre and date so adding several shows is quick.
            resetForm({
                values: {
                    ...initialValues,
                    theatreId: values.theatreId,
                    date: values.date,
                },
            })
            onCreated(show)
        } catch (error) {
            if (isApiError(error) && error.details?.fields) {
                setErrors(toFormErrors(error.details.fields))
            }
            toast.error({
                title: 'Could not create show',
                description: getErrorMessage(error),
            })
        }
    }

    return (
        <Formik
            initialValues={initialValues}
            validationSchema={createShowSchema}
            onSubmit={handleSubmit}
        >
            {({ values, setFieldValue, isSubmitting }) => (
                <Form noValidate className="flex flex-col gap-4">
                    <FormikSelectField
                        name="theatreId"
                        label="Theatre"
                        required
                        options={theatres.map((theatre) => ({
                            value: theatre.id,
                            label: `${theatre.name} · ${theatre.city}`,
                        }))}
                    />
                    <FormikTextField
                        name="movieTitle"
                        label="Movie name"
                        placeholder="e.g. Starfall"
                        required
                    />

                    <div className="grid grid-cols-2 gap-4">
                        <FormikSelectField
                            name="language"
                            label="Language"
                            options={LANGUAGES.map((language) => ({
                                value: language,
                                label: language,
                            }))}
                        />
                        <FormikSelectField
                            name="certificate"
                            label="Certificate"
                            options={CERTIFICATES.map((certificate) => ({
                                value: certificate,
                                label: certificate,
                            }))}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <FormikTextField
                            name="durationMinutes"
                            type="number"
                            inputMode="numeric"
                            min={30}
                            max={300}
                            label="Duration (min)"
                            required
                        />
                        <div className="flex flex-col gap-1.5">
                            <span className="text-sm font-medium text-content">
                                Projection
                            </span>
                            <SegmentedControl
                                label="Projection"
                                options={[
                                    { value: '2D', label: '2D' },
                                    { value: '3D', label: '3D' },
                                ]}
                                value={values.projection}
                                onChange={(value) => setFieldValue('projection', value)}
                                className="h-11 self-start"
                            />
                        </div>
                    </div>
                    {values.projection === '3D' && (
                        <p className="-mt-2 text-xs text-content-muted">
                            {GLASSES_FEE_NOTE}
                        </p>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <FormikTextField
                            name="date"
                            type="date"
                            min={todayKey}
                            label="Date"
                            required
                        />
                        <FormikTextField
                            name="startTime"
                            type="time"
                            step={300}
                            label="Start time (IST)"
                            required
                        />
                    </div>

                    <Button
                        type="submit"
                        size="lg"
                        isLoading={isSubmitting}
                        leftIcon={<PlusIcon size={18} />}
                        className="mt-2"
                    >
                        Create show
                    </Button>
                </Form>
            )}
        </Formik>
    )
}
