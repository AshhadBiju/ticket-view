'use client'

import { TicketIcon } from '@/components/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { useBookingsByPhone } from '@/features/booking/api'
import { CancelBookingDialog } from '@/features/booking/components/CancelBookingDialog'
import { BookingListItem } from '@/features/my-bookings/components/BookingListItem'
import { PhoneLookupForm } from '@/features/my-bookings/components/PhoneLookupForm'
import { useNow } from '@/hooks/useNow'
import { formatPhone, normalizePhone } from '@/lib/phone'
import type { Booking } from '@/types/booking'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'

/**
 * Look up bookings by phone number (no login needed). The phone is kept in the URL
 * (?phone=...) so refreshing or going back keeps the results.
 */
export function MyBookingsView() {
    const router = useRouter()
    const pathname = usePathname()
    const phoneParam = useSearchParams().get('phone')
    const phone = phoneParam ? normalizePhone(phoneParam) : null

    const bookingsQuery = useBookingsByPhone(phone)
    const now = useNow()
    const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null)

    const search = (value: string) => {
        router.replace(`${pathname}?phone=${normalizePhone(value)}`, { scroll: false })
    }

    const bookings = bookingsQuery.data ?? []
    const upcoming = bookings.filter(
        (booking) =>
            booking.status === 'CONFIRMED' &&
            new Date(booking.show.endsAt).getTime() > now
    )
    const past = bookings.filter((booking) => !upcoming.includes(booking))

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
            <PageHeader
                title="My bookings"
                description="Enter the mobile number you booked with to see or cancel your tickets."
            />

            <div className="flex flex-col gap-2">
                <PhoneLookupForm
                    key={phone ?? 'empty'}
                    initialPhone={phone ?? ''}
                    isSearching={bookingsQuery.isFetching}
                    onSearch={search}
                />
                <p className="text-xs text-content-subtle">
                    Demo: try{' '}
                    <button
                        type="button"
                        onClick={() => search('9876543210')}
                        className="text-content-muted underline underline-offset-2 hover:text-content"
                    >
                        98765 43210
                    </button>
                </p>
            </div>

            {phone && bookingsQuery.isPending && (
                <div className="flex flex-col gap-3">
                    <Skeleton className="h-28 rounded-2xl" />
                    <Skeleton className="h-28 rounded-2xl" />
                </div>
            )}

            {bookingsQuery.error && (
                <ErrorState
                    error={bookingsQuery.error}
                    onRetry={() => bookingsQuery.refetch()}
                />
            )}

            {phone && bookingsQuery.isSuccess && bookings.length === 0 && (
                <EmptyState
                    icon={<TicketIcon />}
                    title="No bookings found"
                    description={`We could not find any bookings for +91 ${formatPhone(phone)}. Check the number and try again.`}
                    action={<ButtonLink href="/">Book a show</ButtonLink>}
                />
            )}

            {bookings.length > 0 && (
                <>
                    <BookingSection
                        title="Upcoming"
                        bookings={upcoming}
                        now={now}
                        emptyText="No upcoming shows."
                        onCancel={setBookingToCancel}
                    />
                    <BookingSection
                        title="Past and cancelled"
                        bookings={past}
                        now={now}
                        onCancel={setBookingToCancel}
                    />
                </>
            )}

            <CancelBookingDialog
                booking={bookingToCancel}
                onClose={() => setBookingToCancel(null)}
            />
        </div>
    )
}

function BookingSection({
    title,
    bookings,
    now,
    emptyText,
    onCancel,
}: {
    title: string
    bookings: Booking[]
    now: number
    emptyText?: string
    onCancel: (booking: Booking) => void
}) {
    if (bookings.length === 0 && !emptyText) return null

    return (
        <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-content-muted">
                {title} ({bookings.length})
            </h2>
            {bookings.length === 0 ? (
                <p className="text-sm text-content-subtle">{emptyText}</p>
            ) : (
                bookings.map((booking) => (
                    <BookingListItem
                        key={booking.id}
                        booking={booking}
                        now={now}
                        onCancel={onCancel}
                    />
                ))
            )}
        </section>
    )
}

export function MyBookingsSkeleton() {
    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-11 rounded-xl" />
        </div>
    )
}
