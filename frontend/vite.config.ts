import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        // `@/features/...` -> `src/features/...` (keep in sync with tsconfig.app.json "paths").
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 3000 },
    preview: { port: 3000 },
    build: {
        // The three.js chunk (~930 kB) is over Vite's default 500 kB warning, but it is
        // only downloaded when the 3D seat view opens, so it never slows the first load.
        chunkSizeWarningLimit: 1000,
    },
})
