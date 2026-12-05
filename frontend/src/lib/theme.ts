export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

/** Also read by the inline script in index.html, so change both together. */
export const THEME_STORAGE_KEY = 'theme'

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
    if (preference !== 'system') return preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: ResolvedTheme) {
    document.documentElement.setAttribute('data-theme', theme)
}
