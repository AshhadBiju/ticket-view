import { NavigationProgress } from '@/components/layout/NavigationProgress'
import { Navbar } from '@/components/layout/Navbar'
import { Outlet, ScrollRestoration } from 'react-router'

/** Shell shared by every page: navbar on top, the current page below. */
export function RootLayout() {
    return (
        <div className="flex min-h-dvh flex-col">
            <NavigationProgress />
            <Navbar />
            <main className="flex flex-1 flex-col">
                <Outlet />
            </main>
            {/* Scrolls to the top on new pages and back to where you were on "Back". */}
            <ScrollRestoration />
        </div>
    )
}
