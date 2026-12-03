'use client'

import { NAV_LINKS } from '@/config/site'
import { cn } from '@/lib/cn'
import { motion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface NavLinksProps {
    /** 'row' for the desktop bar, 'column' for the mobile menu. */
    direction?: 'row' | 'column'
    onNavigate?: () => void
}

function isActiveLink(pathname: string | null, href: string): boolean {
    if (!pathname) return false
    if (href === '/') return pathname === '/' || pathname.startsWith('/theatres')
    return pathname.startsWith(href)
}

/**
 * Reads the URL to highlight the current page. Under Cache Components this can
 * suspend, so the Navbar wraps it in <Suspense> with <StaticNavLinks> as fallback.
 */
export function NavLinks({ direction = 'row', onNavigate }: NavLinksProps) {
    const pathname = usePathname()
    return (
        <NavLinkList pathname={pathname} direction={direction} onNavigate={onNavigate} />
    )
}

/** Same links without an active state. Used while the URL is not known yet. */
export function StaticNavLinks({ direction = 'row' }: NavLinksProps) {
    return <NavLinkList pathname={null} direction={direction} />
}

function NavLinkList({
    pathname,
    direction,
    onNavigate,
}: NavLinksProps & { pathname: string | null }) {
    return (
        <nav
            aria-label="Main"
            className={cn(
                'flex',
                direction === 'row' ? 'items-center gap-1' : 'flex-col gap-1'
            )}
        >
            {NAV_LINKS.map((link) => {
                const isActive = isActiveLink(pathname, link.href)
                return (
                    <Link
                        key={link.href}
                        href={link.href}
                        onClick={onNavigate}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                            'relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                            isActive
                                ? 'text-content'
                                : 'text-content-muted hover:text-content'
                        )}
                    >
                        {isActive && (
                            <motion.span
                                layoutId={`nav-active-${direction}`}
                                className="absolute inset-0 rounded-full bg-surface-muted"
                                transition={{
                                    type: 'spring',
                                    stiffness: 500,
                                    damping: 40,
                                }}
                            />
                        )}
                        <span className="relative">{link.label}</span>
                    </Link>
                )
            })}
        </nav>
    )
}
