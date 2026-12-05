import { NAV_LINKS } from '@/config/site'
import { cn } from '@/lib/cn'
import { motion } from 'motion/react'
import { Link, useLocation } from 'react-router'

interface NavLinksProps {
    /** 'row' for the desktop bar, 'column' for the mobile menu. */
    direction?: 'row' | 'column'
    onNavigate?: () => void
}

function isActiveLink(pathname: string, href: string): boolean {
    // Theatre pages are part of the "Theatres" section.
    if (href === '/') return pathname === '/' || pathname.startsWith('/theatres')
    return pathname.startsWith(href)
}

/** Main navigation. The active link gets a pill that slides between items. */
export function NavLinks({ direction = 'row', onNavigate }: NavLinksProps) {
    const { pathname } = useLocation()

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
                        to={link.href}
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
