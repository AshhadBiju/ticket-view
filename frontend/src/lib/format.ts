import { SITE } from '@/config/site'

const currencyFormatter = new Intl.NumberFormat(SITE.locale, {
    style: 'currency',
    currency: SITE.currency,
    maximumFractionDigits: 0,
})

const timeFormatter = new Intl.DateTimeFormat(SITE.locale, {
    timeZone: SITE.timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
})

const dayFormatter = new Intl.DateTimeFormat(SITE.locale, {
    timeZone: SITE.timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
})

const fullDateFormatter = new Intl.DateTimeFormat(SITE.locale, {
    timeZone: SITE.timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
})

/** Formats a date as YYYY-MM-DD in the theatre timezone. */
const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
})

/** 300 -> "₹300" */
export function formatCurrency(amount: number): string {
    return currencyFormatter.format(amount)
}

/** "7:30 pm" */
export function formatTime(iso: string): string {
    return timeFormatter.format(new Date(iso))
}

/** "Fri, 5 Dec" */
export function formatDay(iso: string): string {
    return dayFormatter.format(new Date(iso))
}

/** "Friday, 5 December" */
export function formatFullDate(iso: string): string {
    return fullDateFormatter.format(new Date(iso))
}

/** "Fri, 5 Dec · 7:30 pm" */
export function formatShowDateTime(iso: string): string {
    return `${formatDay(iso)} · ${formatTime(iso)}`
}

/** 148 -> "2h 28m" */
export function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    if (hours === 0) return `${rest}m`
    return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

/** Calendar date ("2026-12-05") of a moment, in the theatre timezone. */
export function toDateKey(date: Date | string): string {
    return dateKeyFormatter.format(new Date(date))
}

/** "2026-12-05" + "19:30" (theatre time) -> ISO timestamp. */
export function toIsoFromLocal(dateKey: string, time: string): string {
    return new Date(`${dateKey}T${time}:00${SITE.timeZoneOffset}`).toISOString()
}

/** "Today", "Tomorrow" or "Fri, 5 Dec" for a date key. */
export function formatDateKeyLabel(dateKey: string, todayKey: string): string {
    if (dateKey === todayKey) return 'Today'
    const tomorrowKey = addDaysToDateKey(todayKey, 1)
    if (dateKey === tomorrowKey) return 'Tomorrow'
    return formatDay(`${dateKey}T12:00:00${SITE.timeZoneOffset}`)
}

/** "2026-12-05" + 2 -> "2026-12-07" */
export function addDaysToDateKey(dateKey: string, days: number): string {
    const date = new Date(`${dateKey}T12:00:00${SITE.timeZoneOffset}`)
    date.setUTCDate(date.getUTCDate() + days)
    return toDateKey(date)
}

/** "1 seat" / "3 seats" */
export function pluralize(
    count: number,
    singular: string,
    plural = `${singular}s`
): string {
    return `${count} ${count === 1 ? singular : plural}`
}
