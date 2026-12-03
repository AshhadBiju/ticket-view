import type { Movie } from '@/types/show'

export interface MovieSeed extends Movie {
    /** Released in 3D; screens that support it play the 3D version. */
    is3D: boolean
}

/** Fictional films used for seed shows. */
export const MOVIE_SEEDS: MovieSeed[] = [
    {
        title: 'Starfall',
        language: 'English',
        durationMinutes: 148,
        certificate: 'UA',
        is3D: true,
    },
    {
        title: 'The Last Monsoon',
        language: 'Malayalam',
        durationMinutes: 132,
        certificate: 'U',
        is3D: false,
    },
    {
        title: 'Neon Tides',
        language: 'Hindi',
        durationMinutes: 155,
        certificate: 'UA',
        is3D: false,
    },
    {
        title: 'Echoes of Kaveri',
        language: 'Tamil',
        durationMinutes: 140,
        certificate: 'U',
        is3D: false,
    },
    {
        title: 'Iron Orchard',
        language: 'English',
        durationMinutes: 125,
        certificate: 'A',
        is3D: false,
    },
    {
        title: 'Paper Planets',
        language: 'English',
        durationMinutes: 105,
        certificate: 'U',
        is3D: true,
    },
]

/** Start times used for every theatre, in theatre local time. Spaced for the longest film. */
export const DAILY_START_TIMES = ['10:00', '13:30', '17:00', '20:30']

/** How many days of shows to create, starting today. */
export const SEED_DAYS = 7
