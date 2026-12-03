'use client'

import { CloseIcon, LogoIcon, MenuIcon } from '@/components/icons'
import { Container } from '@/components/layout/Container'
import { NavLinks, StaticNavLinks } from '@/components/layout/NavLinks'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { IconButton } from '@/components/ui/IconButton'
import { SITE } from '@/config/site'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { Suspense, useState } from 'react'

export function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const closeMenu = () => setIsMenuOpen(false)

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
            <Container className="flex h-16 items-center justify-between gap-4">
                <Link
                    href="/"
                    onClick={closeMenu}
                    className="flex items-center gap-2 font-semibold tracking-tight text-content"
                >
                    <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground">
                        <LogoIcon size={18} />
                    </span>
                    {SITE.name}
                </Link>

                <div className="hidden items-center gap-3 md:flex">
                    <Suspense fallback={<StaticNavLinks />}>
                        <NavLinks />
                    </Suspense>
                    <ThemeToggle />
                </div>

                <IconButton
                    className="md:hidden"
                    label={isMenuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={isMenuOpen}
                    icon={isMenuOpen ? <CloseIcon /> : <MenuIcon />}
                    onClick={() => setIsMenuOpen((open) => !open)}
                />
            </Container>

            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-border md:hidden"
                    >
                        <Container className="flex flex-col gap-4 py-4">
                            <Suspense fallback={<StaticNavLinks direction="column" />}>
                                <NavLinks direction="column" onNavigate={closeMenu} />
                            </Suspense>
                            <div className="flex items-center justify-between px-3.5">
                                <span className="text-sm text-content-muted">Theme</span>
                                <ThemeToggle />
                            </div>
                        </Container>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    )
}
