import { AnimatePresence, motion } from 'motion/react'
import { useNavigation } from 'react-router'

/**
 * Thin bar at the top of the window while the next page's code downloads.
 * The current page stays visible until then, so the bar is the only hint.
 */
export function NavigationProgress() {
    const isNavigating = useNavigation().state !== 'idle'

    return (
        <AnimatePresence>
            {isNavigating && (
                <motion.div
                    aria-hidden
                    className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-accent"
                    initial={{ scaleX: 0, opacity: 1 }}
                    animate={{
                        scaleX: 0.8,
                        transition: { duration: 2, ease: 'easeOut' },
                    }}
                    exit={{ scaleX: 1, opacity: 0, transition: { duration: 0.25 } }}
                />
            )}
        </AnimatePresence>
    )
}
