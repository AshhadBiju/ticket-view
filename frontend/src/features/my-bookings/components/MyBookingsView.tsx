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
import { isUsingMockApi } from '@/lib/api/client'
import { formatPhone, normalizePhone } from '@/lib/phone'
import type { Booking } from '@/types/booking'
import { useState } from 'react'
import { useSearchParams } from 'react-router'

/** Phone number of the sample booking in the mock data (see mock-server/seed). */
const DEMO_PHONE = '9876543210'

/**
 * Look up bookings by phone number (no login needed). The phone is kept in the URL
 * (?phone=...) so refreshing or going back keeps the results.
 */
export function MyBookingsView() {
    const [searchParams, setSearchParams] = useSearchParams()
    const phoneParam = searchParams.get('phone')
    const phone = phoneParam ? normalizePhone(phoneParam) : null

    const bookingsQuery = useBookingsByPhone(phone)
    const now = useNow()
    const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null)

    const search = (value: string) => {
        setSearchParams(
            { phone: normalizePhone(value) },
            { replace: true, preventScrollReset: true }
        )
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
                {isUsingMockApi && (
                    <p className="text-xs text-content-subtle">
                        Demo: try{' '}
                        <button
                            type="button"
                            onClick={() => search(DEMO_PHONE)}
                            className="text-content-muted underline underline-offset-2 hover:text-content"
                        >
                            {formatPhone(DEMO_PHONE)}
                        </button>
                    </p>
                )}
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
                    action={<ButtonLink to="/">Book a show</ButtonLink>}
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
