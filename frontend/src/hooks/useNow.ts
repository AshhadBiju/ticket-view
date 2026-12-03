import { useEffect, useState } from 'react'

/**
 * Current time (epoch ms) that refreshes on an interval, for countdowns and
 * "has this show started?" checks. Must render inside a <Suspense> boundary,
 * because it reads the clock during render.
 */
export function useNow(updateEveryMs = 30_000): number {
    const [now, setNow] = useState(() => Date.now())

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), updateEveryMs)
        return () => window.clearInterval(timer)
    }, [updateEveryMs])

    return now
}
