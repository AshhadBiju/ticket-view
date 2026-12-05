import { PageLoader } from '@/components/layout/PageLoader'
import { RootLayout } from '@/layouts/RootLayout'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'

/**
 * Loads a page's code only when its URL is first visited, so the first load stays small.
 * lazyPage(() => import('@/pages/AdminPage'), (module) => module.AdminPage)
 */
function lazyPage<TModule>(
    load: () => Promise<TModule>,
    pick: (module: TModule) => ComponentType
) {
    return async () => ({ Component: pick(await load()) })
}

/**
 * Every URL in the app. The booking flow is:
 * / -> /theatres/:theatreId -> /shows/:showId -> /checkout/:holdId -> /bookings/:bookingId
 */
export const router = createBrowserRouter([
    {
        element: <RootLayout />,
        // Shown while the first page's code downloads.
        hydrateFallbackElement: <PageLoader />,
        children: [
            {
                // Pathless route: catches page crashes but keeps the navbar on screen.
                errorElement: <RouteErrorPage />,
                children: [
                    {
                        path: '/',
                        lazy: lazyPage(
                            () => import('@/pages/HomePage'),
                            (module) => module.HomePage
                        ),
                    },
                    {
                        path: '/theatres/:theatreId',
                        lazy: lazyPage(
                            () => import('@/pages/TheatrePage'),
                            (module) => module.TheatrePage
                        ),
                    },
                    {
                        path: '/shows/:showId',
                        lazy: lazyPage(
                            () => import('@/pages/ShowPage'),
                            (module) => module.ShowPage
                        ),
                    },
                    {
                        path: '/checkout/:holdId',
                        lazy: lazyPage(
                            () => import('@/pages/CheckoutPage'),
                            (module) => module.CheckoutPage
                        ),
                    },
                    {
                        path: '/bookings',
                        lazy: lazyPage(
                            () => import('@/pages/MyBookingsPage'),
                            (module) => module.MyBookingsPage
                        ),
                    },
                    {
                        path: '/bookings/:bookingId',
                        lazy: lazyPage(
                            () => import('@/pages/BookingPage'),
                            (module) => module.BookingPage
                        ),
                    },
                    {
                        path: '/admin',
                        lazy: lazyPage(
                            () => import('@/pages/AdminPage'),
                            (module) => module.AdminPage
                        ),
                    },
                    {
                        path: '*',
                        lazy: lazyPage(
                            () => import('@/pages/NotFoundPage'),
                            (module) => module.NotFoundPage
                        ),
                    },
                ],
            },
        ],
    },
])
