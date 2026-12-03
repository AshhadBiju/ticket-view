'use client'

import { Component, type ReactNode } from 'react'

interface ErrorBoundaryProps {
    fallback: ReactNode
    children: ReactNode
}

/**
 * Catches render errors in part of the page (e.g. no WebGL support) and shows
 * a fallback instead of breaking the whole page.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
    state = { hasError: false }

    static getDerivedStateFromError() {
        return { hasError: true }
    }

    componentDidCatch(error: unknown) {
        console.error('[ErrorBoundary]', error)
    }

    render() {
        return this.state.hasError ? this.props.fallback : this.props.children
    }
}
