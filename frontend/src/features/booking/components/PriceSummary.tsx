import { formatCurrency } from '@/lib/format'
import type { BookedSeat, PriceBreakdown, Refund } from '@/types/booking'

interface PriceSummaryProps {
    seats: BookedSeat[]
    price: PriceBreakdown
    refund?: Refund
}

/** Groups seats by tier ("Gold × 2  ₹600"), then the 3D glasses fee and total. */
export function PriceSummary({ seats, price, refund }: PriceSummaryProps) {
    const tiers = new Map<string, { count: number; price: number }>()
    seats.forEach((seat) => {
        const current = tiers.get(seat.tierName) ?? { count: 0, price: seat.price }
        tiers.set(seat.tierName, { ...current, count: current.count + 1 })
    })

    return (
        <dl className="flex flex-col gap-2 text-sm">
            {[...tiers.entries()].map(([tierName, tier]) => (
                <Row
                    key={tierName}
                    label={`${tierName} × ${tier.count}`}
                    value={formatCurrency(tier.price * tier.count)}
                />
            ))}
            {price.glassesFee > 0 && (
                <Row label="3D glasses" value={formatCurrency(price.glassesFee)} />
            )}
            <div className="mt-1 flex items-center justify-between border-t border-border pt-3">
                <dt className="font-semibold text-content">Total</dt>
                <dd className="text-lg font-semibold text-content tabular-nums">
                    {formatCurrency(price.total)}
                </dd>
            </div>
            {refund && (
                <>
                    <Row
                        label="Processing fee"
                        value={`− ${formatCurrency(refund.processingFee)}`}
                    />
                    <div className="flex items-center justify-between">
                        <dt className="font-medium text-success">Refunded</dt>
                        <dd className="font-semibold text-success tabular-nums">
                            {formatCurrency(refund.amount)}
                        </dd>
                    </div>
                </>
            )}
        </dl>
    )
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between">
            <dt className="text-content-muted">{label}</dt>
            <dd className="text-content tabular-nums">{value}</dd>
        </div>
    )
}
