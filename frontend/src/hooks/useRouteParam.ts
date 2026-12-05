import { useParams } from 'react-router'

/**
 * Reads a `:param` from the current URL, e.g. useRouteParam('showId') on /shows/:showId.
 * Only use it in pages whose route defines that param (see src/router.tsx).
 */
export function useRouteParam(name: string): string {
    const value = useParams()[name]
    if (!value)
        throw new Error(`Route param ":${name}" is missing. Check src/router.tsx.`)
    return value
}
