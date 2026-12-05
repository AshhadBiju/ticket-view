import { SITE } from '@/config/site'
import { useEffect } from 'react'

/** Sets the browser tab title: "Checkout · Reelseat". Without a title: "Reelseat". */
export function usePageTitle(title?: string) {
    useEffect(() => {
        document.title = title ? `${title} · ${SITE.name}` : SITE.name
    }, [title])
}
