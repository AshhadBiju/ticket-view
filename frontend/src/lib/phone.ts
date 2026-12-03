/** Indian mobile numbers: 10 digits starting with 6, 7, 8 or 9. */
export const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/

/** "+91 98765 43210" -> "9876543210". Keeps only the last 10 digits after removing +91/0. */
export function normalizePhone(input: string): string {
    const digits = input.replace(/\D/g, '')
    if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
    if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
    return digits
}

export function isValidPhone(input: string): boolean {
    return INDIAN_MOBILE_PATTERN.test(normalizePhone(input))
}

/** "9876543210" -> "98765 43210" */
export function formatPhone(phone: string): string {
    return phone.length === 10 ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone
}
