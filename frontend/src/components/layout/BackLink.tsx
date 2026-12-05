import { ChevronLeftIcon } from '@/components/icons'
import { Link } from 'react-router'

interface BackLinkProps {
    to: string
    children: React.ReactNode
}

export function BackLink({ to, children }: BackLinkProps) {
    return (
        <Link
            to={to}
            className="inline-flex items-center gap-1 text-sm text-content-muted transition-colors hover:text-content"
        >
            <ChevronLeftIcon size={16} />
            {children}
        </Link>
    )
}
