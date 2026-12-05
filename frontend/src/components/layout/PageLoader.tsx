import { Spinner } from '@/components/ui/Spinner'

/** Full-screen spinner shown only while the app's first page downloads. */
export function PageLoader() {
    return (
        <div className="grid min-h-dvh place-items-center text-content-subtle">
            <Spinner className="size-6" label="Loading page" />
        </div>
    )
}
