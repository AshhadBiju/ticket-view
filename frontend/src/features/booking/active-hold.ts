/**
 * Remembers the user's current hold per show (in this browser tab), so if they
 * come back to change seats we can release the old hold first instead of
 * blocking their own seats for 5 minutes.
 */
const storageKey = (showId: string) => `active-hold:${showId}`

export function getActiveHoldId(showId: string): string | null {
    try {
        return sessionStorage.getItem(storageKey(showId))
    } catch {
        return null
    }
}

export function setActiveHoldId(showId: string, holdId: string) {
    try {
        sessionStorage.setItem(storageKey(showId), holdId)
    } catch {
        // Not critical: the old hold will simply expire on its own.
    }
}

export function clearActiveHoldId(showId: string) {
    try {
        sessionStorage.removeItem(storageKey(showId))
    } catch {
        // Ignore.
    }
}
