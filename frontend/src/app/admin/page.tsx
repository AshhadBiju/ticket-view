import { Container } from '@/components/layout/Container'
import { AdminSkeleton, AdminView } from '@/features/admin/components/AdminView'
import { Suspense } from 'react'

export const metadata = { title: 'Admin' }

export default function AdminPage() {
    return (
        <Container className="py-8 sm:py-12">
            <Suspense fallback={<AdminSkeleton />}>
                <AdminView />
            </Suspense>
        </Container>
    )
}
