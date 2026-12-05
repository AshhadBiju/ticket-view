/// <reference types="vite/client" />

/** Build-time settings. Set them in `.env.local` (see `.env.example`). */
interface ImportMetaEnv {
    /**
     * Base URL of the real backend, e.g. `http://localhost:8080/api`.
     * Leave empty to use the built-in mock API that runs in the browser.
     */
    readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
