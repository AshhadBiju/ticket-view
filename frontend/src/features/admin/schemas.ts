import { toIsoFromLocal } from '@/lib/format'
import type { CreateShowRequest, Projection } from '@/types/show'
import * as yup from 'yup'

export const LANGUAGES = [
    'English',
    'Hindi',
    'Malayalam',
    'Tamil',
    'Telugu',
    'Kannada',
    'Bengali',
    'Marathi',
]

export const CERTIFICATES = ['U', 'UA', 'UA 7+', 'UA 13+', 'UA 16+', 'A']

export interface CreateShowFormValues {
    theatreId: string
    movieTitle: string
    language: string
    certificate: string
    durationMinutes: number | ''
    projection: Projection
    /** YYYY-MM-DD, theatre time. */
    date: string
    /** HH:mm, theatre time. */
    startTime: string
}

export const createShowSchema = yup.object({
    theatreId: yup.string().required('Choose a theatre.'),
    movieTitle: yup
        .string()
        .trim()
        .required('Enter the movie name.')
        .max(100, 'Movie name is too long.'),
    language: yup.string().required('Choose a language.'),
    certificate: yup.string().required('Choose a certificate.'),
    durationMinutes: yup
        .number()
        .typeError('Enter the duration in minutes.')
        .required('Enter the duration in minutes.')
        .integer('Use whole minutes.')
        .min(30, 'At least 30 minutes.')
        .max(300, 'At most 300 minutes.'),
    projection: yup.mixed<Projection>().oneOf(['2D', '3D']).required(),
    date: yup.string().required('Choose a date.'),
    startTime: yup
        .string()
        .required('Choose a start time.')
        .test('in-future', 'The show must start in the future.', function (time) {
            const { date } = this.parent as CreateShowFormValues
            if (!date || !time) return true
            return new Date(toIsoFromLocal(date, time)).getTime() > Date.now()
        }),
})

export function toCreateShowRequest(values: CreateShowFormValues): CreateShowRequest {
    return {
        theatreId: values.theatreId,
        movieTitle: values.movieTitle.trim(),
        language: values.language,
        certificate: values.certificate,
        durationMinutes: Number(values.durationMinutes),
        projection: values.projection,
        startsAt: toIsoFromLocal(values.date, values.startTime),
    }
}

/** Maps API field names to form field names (the API has one startsAt field). */
export function toFormErrors(fields: Record<string, string>) {
    const { startsAt, ...rest } = fields
    return startsAt ? { ...rest, startTime: startsAt } : rest
}
