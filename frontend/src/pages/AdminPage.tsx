import { Container } from '@/components/layout/Container'
import { AdminView } from '@/features/admin/components/AdminView'
import { usePageTitle } from '@/hooks/usePageTitle'

/** /admin */
export function AdminPage() {
    usePageTitle('Admin')

    return (
        <Container className="py-8 sm:py-12">
            <AdminView />
        </Container>
    )
}
