/// <reference types="vite/client" />

/** Build-time settings. Set them in `.env.local` (see `.env.example`). */
interface ImportMetaEnv {
    /** Base URL of the backend API. Default: `http://localhost:8080/api`. */
    readonly VITE_API_BASE_URL?: string
    /** `true` to use the built-in mock API that runs in the browser instead of the backend. */
    readonly VITE_USE_MOCK_API?: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
