import {
    applyTheme,
    resolveTheme,
    THEME_STORAGE_KEY,
    type ResolvedTheme,
    type ThemePreference,
} from '@/lib/theme'
import { ThemeContext } from '@/providers/theme-context'
import { useEffect, useSyncExternalStore } from 'react'

/*
 * The theme lives outside React (localStorage + the OS setting), so we read it with
 * useSyncExternalStore. Components re-render when the user picks a theme, the OS
 * theme changes, or another tab changes the setting.
 */
const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
    listeners.add(onChange)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', onChange)
    window.addEventListener('storage', onChange)

    return () => {
        listeners.delete(onChange)
        media.removeEventListener('change', onChange)
        window.removeEventListener('storage', onChange)
    }
}

function readPreference(): ThemePreference {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY)
        if (stored === 'light' || stored === 'dark' || stored === 'system') return stored
    } catch {
        // Storage can be blocked (private mode); fall back to the system theme.
    }
    return 'system'
}

function readResolvedTheme(): ResolvedTheme {
    return resolveTheme(readPreference())
}

function setPreference(preference: ThemePreference) {
    try {
        localStorage.setItem(THEME_STORAGE_KEY, preference)
    } catch {
        // Ignore: the theme still changes for this visit through the listeners below.
    }
    applyTheme(resolveTheme(preference))
    listeners.forEach((listener) => listener())
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const preference = useSyncExternalStore(subscribe, readPreference)
    const theme = useSyncExternalStore(subscribe, readResolvedTheme)

    // Keep the <html data-theme> attribute in sync (also restores it after
    // React Strict Mode remounts in development).
    useEffect(() => {
        applyTheme(theme)
    }, [theme])

    return (
        <ThemeContext.Provider value={{ preference, theme, setPreference }}>
            {children}
        </ThemeContext.Provider>
    )
}
