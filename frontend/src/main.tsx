import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './index.css'

import { App } from '@/App'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing <div id="root"> in index.html')

createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>
)
