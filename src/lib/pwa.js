// Registro agresivo de Service Worker para que la PWA siempre tenga
// la última versión publicada sin que Santi ni Nico tengan que reinstalar
// ni limpiar caché a mano.

import { registerSW } from 'virtual:pwa-register';

const INTERVALO_REVISION_MS = 10 * 60 * 1000; // cada 10 minutos

export function configurarActualizacionPWA() {
    if (!('serviceWorker' in navigator)) return;

    let recargando = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (recargando) return;
        recargando = true;
        window.location.reload();
    });

    const actualizarSW = registerSW({
        immediate: true,
        onNeedRefresh() {
            // Con registerType: 'autoUpdate' + skipWaiting, forzamos el salto al
            // nuevo SW de inmediato.
            actualizarSW(true);
        },
        onRegisteredSW(_swUrl, registration) {
            if (!registration) return;

            const buscarUpdate = () => {
                if (navigator.onLine) {
                    registration.update().catch(() => {});
                }
            };

            // 1. Revisa apenas abre la app
            buscarUpdate();

            // 2. Revisa cada vez que se vuelve a la app desde el celular
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) buscarUpdate();
            });

            // 3. Revisa cuando vuelve internet
            window.addEventListener('online', buscarUpdate);

            // 4. Revisa periódicamente si quedó abierta
            setInterval(buscarUpdate, INTERVALO_REVISION_MS);
        }
    });
}
