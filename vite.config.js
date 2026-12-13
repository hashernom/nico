import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        VitePWA({
            strategies: 'generateSW',
            registerType: 'autoUpdate',
            includeAssets: [
                'favicon.svg',
                'apple-touch-icon.png',
                'img/aero-wallpaper-desktop.webp',
                'img/aero-wallpaper-mobile.webp'
            ],
            manifest: {
                name: 'SNos · SantiNico Operating System',
                short_name: 'SNos',
                description: 'SantiNico Operating System — Escritorio Frutiger Aero compartido',
                lang: 'es',
                display: 'standalone',
                orientation: 'portrait',
                theme_color: '#d92b82',
                background_color: '#0d040a',
                icons: [
                    {
                        src: 'pwa-192x192.png',
                        sizes: '192x192',
                        type: 'image/png'
                    },
                    {
                        src: 'pwa-512x512.png',
                        sizes: '512x512',
                        type: 'image/png'
                    },
                    {
                        src: 'pwa-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any maskable'
                    }
                ]
            },
            workbox: {
                // Solo se precachea la app (HTML, JS, CSS, fuentes, íconos, wallpapers).
                // Supabase, TMDB y /api/* nunca se cachean.
                globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
                navigateFallbackDenylist: [/^\/api\//],
                cleanupOutdatedCaches: true,
                skipWaiting: true,
                clientsClaim: true
            }
        })
    ],
    server: {
        port: 5173
    },
    build: {
        outDir: 'dist',
        // Las fotos se sirven desde Supabase Storage; el bundle queda liviano.
        assetsInlineLimit: 4096
    },
    test: {
        include: ['src/**/*.test.js']
    }
});
