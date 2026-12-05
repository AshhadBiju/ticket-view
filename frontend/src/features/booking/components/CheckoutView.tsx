import { ClockIcon, TicketIcon } from '@/components/icons'
import { BackLink } from '@/components/layout/BackLink'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { HOLD_DURATION_MS } from '@/config/site'
import { clearActiveHoldId } from '@/features/booking/active-hold'
import { useCreateBooking, useHold, useReleaseHold } from '@/features/booking/api'
import { CheckoutForm } from '@/features/booking/components/CheckoutForm'
import { HoldCountdown } from '@/features/booking/components/HoldCountdown'
import { PriceSummary } from '@/features/booking/components/PriceSummary'
import { ShowSummary } from '@/features/booking/components/ShowSummary'
import type { CustomerDetails } from '@/features/booking/schemas'
import { useNow } from '@/hooks/useNow'
import { getErrorMessage, isApiError } from '@/lib/api/api-error'
import { createId } from '@/lib/id'
import { normalizePhone } from '@/lib/phone'
import { useToast } from '@/providers/toast-context'
import type { FormikHelpers } from 'formik'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'

/**
 * Checkout: seats are held for 5 minutes while the user enters name and phone.
 * Handles: expiry (timer or 410 from the server), released/unknown holds (404),
 * server-side validation errors and double submits (idempotency key).
 */
export function CheckoutView({ holdId }: { holdId: string }) {
    const navigate = useNavigate()
    const toast = useToast()
    const now = useNow(1_000)

    const holdQuery = useHold(holdId)
    const createBooking = useCreateBooking()
    const releaseHold = useReleaseHold()

    // One key per checkout: retries or double clicks can never create two bookings.
    const idempotencyKey = useRef<string | null>(null)
    const [expiredByServer, setExpiredByServer] = useState(false)

    if (holdQuery.isPending) return <CheckoutSkeleton />

    if (holdQuery.error) {
        if (isApiError(holdQuery.error) && holdQuery.error.code === 'HOLD_EXPIRED') {
            return <HoldExpired />
        }
        if (isApiError(holdQuery.error) && holdQuery.error.code === 'NOT_FOUND') {
            return (
                <EmptyState
                    icon={<TicketIcon />}
                    title="This checkout is no longer available"
                    description="The seats were released or already booked. Please pick your seats again."
                    action={<ButtonLink to="/">Browse theatres</ButtonLink>}
                />
            )
        }
        return <ErrorState error={holdQuery.error} onRetry={() => holdQuery.refetch()} />
    }

    const hold = holdQuery.data
    // Correct for a wrong device clock using the server's time at the moment we fetched.
    const clockOffsetMs = new Date(hold.serverTime).getTime() - holdQuery.dataUpdatedAt
    const remainingMs = new Date(hold.expiresAt).getTime() - (now + clockOffsetMs)
    const isExpired = expiredByServer || remainingMs <= 0
    const showPath = `/shows/${hold.show.id}`

    if (isExpired) return <HoldExpired showPath={showPath} />

    const handleChangeSeats = () => {
        releaseHold.mutate(hold.id, {
            onSettled: () => {
                clearActiveHoldId(hold.show.id)
                navigate(showPath)
            },
        })
    }

    const handleSubmit = async (
        values: CustomerDetails,
        { setErrors }: FormikHelpers<CustomerDetails>
    ) => {
        idempotencyKey.current ??= createId()
        try {
            const booking = await createBooking.mutateAsync({
                idempotencyKey: idempotencyKey.current,
                body: {
                    holdId: hold.id,
                    customerName: values.customerName.trim(),
                    phone: normalizePhone(values.phone),
                },
            })
            clearActiveHoldId(hold.show.id)
            navigate(`/bookings/${booking.id}?confirmed=1`, { replace: true })
        } catch (error) {
            if (!isApiError(error)) {
                toast.error({
                    title: 'Booking failed',
                    description: getErrorMessage(error),
                })
                return
            }
            if (error.code === 'VALIDATION_ERROR' && error.details?.fields) {
                setErrors(error.details.fields)
            } else if (error.code === 'HOLD_EXPIRED' || error.code === 'NOT_FOUND') {
                setExpiredByServer(true)
            } else {
                toast.error({
                    title: 'Booking failed',
                    description: error.message,
                })
            }
        }
    }

    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                eyebrow={<BackLink to={showPath}>Seat selection</BackLink>}
                title="Checkout"
                description="Check your seats and add your details to confirm."
            />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
                <div className="flex flex-col gap-4">
                    <HoldCountdown remainingMs={remainingMs} totalMs={HOLD_DURATION_MS} />
                    <Card className="p-5 sm:p-6">
                        <ShowSummary show={hold.show} seats={hold.seats} />
                        <div className="mt-5 border-t border-border pt-5">
                            <PriceSummary seats={hold.seats} price={hold.price} />
                        </div>
                    </Card>
                    <Button
                        variant="ghost"
                        onClick={handleChangeSeats}
                        isLoading={releaseHold.isPending}
                        className="self-start"
                    >
                        Change seats
                    </Button>
                </div>

                <Card className="p-5 sm:p-6 lg:sticky lg:top-20">
                    <h2 className="mb-4 text-lg font-semibold text-content">
                        Your details
                    </h2>
                    <CheckoutForm
                        total={hold.price.total}
                        isDisabled={createBooking.isPending}
                        onSubmit={handleSubmit}
                    />
                </Card>
            </div>
        </div>
    )
}

function HoldExpired({ showPath }: { showPath?: string }) {
    return (
        <EmptyState
            icon={<ClockIcon className="text-danger" />}
            title="Your seat hold has expired"
            description="Seats are held for 5 minutes. They have been released so others can book them. Please select your seats again."
            action={
                <ButtonLink to={showPath ?? '/'}>
                    {showPath ? 'Pick seats again' : 'Browse theatres'}
                </ButtonLink>
            }
        />
    )
}

function CheckoutSkeleton() {
    return (
        <div className="flex flex-col gap-6">
            <Skeleton className="h-9 w-48" />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-14 rounded-2xl" />
                    <Skeleton className="h-80 rounded-2xl" />
                </div>
                <Skeleton className="h-96 rounded-2xl" />
            </div>
        </div>
    )
}
