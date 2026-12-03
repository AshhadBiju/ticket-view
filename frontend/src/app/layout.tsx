import { Navbar } from '@/components/layout/Navbar'
import { SITE } from '@/config/site'
import { themeInitScript } from '@/lib/theme'
import { QueryProvider } from '@/providers/QueryProvider'
import { ThemeProvider } from '@/providers/ThemeProvider'
import { ToastProvider } from '@/providers/ToastProvider'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
    title: { default: SITE.name, template: `%s · ${SITE.name}` },
    description: SITE.description,
}

export const viewport: Viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#f6f6f7' },
        { media: '(prefers-color-scheme: dark)', color: '#0b0b0d' },
    ],
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
    return (
        // suppressHydrationWarning: the theme script changes data-theme before React hydrates.
        <html
            lang="en"
            data-theme="light"
            suppressHydrationWarning
            className={`${geistSans.variable} ${geistMono.variable}`}
        >
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
            </head>
            <body className="flex min-h-dvh flex-col">
                <ThemeProvider>
                    <QueryProvider>
                        <ToastProvider>
                            <Navbar />
                            <main className="flex flex-1 flex-col">{children}</main>
                        </ToastProvider>
                    </QueryProvider>
                </ThemeProvider>
            </body>
        </html>
    )
}
