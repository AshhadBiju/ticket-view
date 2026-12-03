import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** False during server render and hydration, true afterwards. Safe way to gate browser-only UI. */
export function useIsClient(): boolean {
    return useSyncExternalStore(
        subscribe,
        () => true,
        () => false
    )
}
