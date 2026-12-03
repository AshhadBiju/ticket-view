export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
    if (preference !== 'system') return preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: ResolvedTheme) {
    document.documentElement.setAttribute('data-theme', theme)
}

/**
 * Runs in <head> before the page paints, so the correct theme is applied
 * immediately and there is no flash of the wrong colours.
 * Must stay plain ES5 and self-contained because it is inlined as a string.
 */
export const themeInitScript = `(function () {
    try {
        var preference = localStorage.getItem('${THEME_STORAGE_KEY}') || 'system';
        var isDark = preference === 'dark' ||
            (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    } catch (e) {}
})();`
