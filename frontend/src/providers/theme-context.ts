import type { ResolvedTheme, ThemePreference } from '@/lib/theme'
import { createContext, useContext } from 'react'

export interface ThemeContextValue {
    /** What the user picked. */
    preference: ThemePreference
    /** What is actually shown (system resolved to light or dark). */
    theme: ResolvedTheme
    setPreference: (preference: ThemePreference) => void
}

/** Filled in by <ThemeProvider>. Read it with useTheme(). */
export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext)
    if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
    return context
}
