'use client'

import { MonitorIcon, MoonIcon, SunIcon } from '@/components/icons'
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl'
import type { ThemePreference } from '@/lib/theme'
import { useTheme } from '@/providers/ThemeProvider'

const THEME_OPTIONS: SegmentOption<ThemePreference>[] = [
    { value: 'light', label: 'Light theme', icon: <SunIcon size={15} /> },
    { value: 'system', label: 'System theme', icon: <MonitorIcon size={15} /> },
    { value: 'dark', label: 'Dark theme', icon: <MoonIcon size={15} /> },
]

export function ThemeToggle({ className }: { className?: string }) {
    const { preference, setPreference } = useTheme()

    return (
        <SegmentedControl
            label="Colour theme"
            size="sm"
            iconOnly
            options={THEME_OPTIONS}
            value={preference}
            onChange={setPreference}
            className={className}
        />
    )
}
