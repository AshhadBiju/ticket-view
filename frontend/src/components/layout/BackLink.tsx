import { ChevronLeftIcon } from '@/components/icons'
import Link from 'next/link'

interface BackLinkProps {
    href: string
    children: React.ReactNode
}

export function BackLink({ href, children }: BackLinkProps) {
    return (
        <Link
            href={href}
            className="inline-flex items-center gap-1 text-sm text-content-muted transition-colors hover:text-content"
        >
            <ChevronLeftIcon size={16} />
            {children}
        </Link>
    )
}
