// Gadgets Frutiger Aero sobre el escritorio:
// - Quién está ahora (Realtime Presence)
// - Aviso offline (PWA)
// (El contador de visitas fue eliminado a pedido de Santiago.)

import { iniciarPresencia, textoPresencia } from '../datos/presencia.js';

export function crearGadgetsAero() {
    const banda = document.createElement('aside');
    banda.className = 'aero-gadgets';
    banda.setAttribute('aria-label', 'Gadgets del escritorio');

    // ── Gadget: Quién está ahora ─────────────────────────────
    const presenciaCard = document.createElement('section');
    presenciaCard.className = 'aero-gadget aero-gadget--presencia';
    presenciaCard.setAttribute('aria-live', 'polite');
    presenciaCard.hidden = true;
    presenciaCard.innerHTML = `
      <span class="presencia-pulso" aria-hidden="true"></span>
      <span class="presencia-texto"></span>
    `;
    const presenciaTextoEl = presenciaCard.querySelector('.presencia-texto');

    function pintarPresencia(nombres) {
        const texto = textoPresencia(nombres);
        if (!texto) {
            presenciaCard.hidden = true;
            return;
        }
        presenciaTextoEl.textContent = texto;
        presenciaCard.hidden = false;
    }

    // ── Gadget: Aviso offline (PWA) ──────────────────────────
    const offlineCard = document.createElement('section');
    offlineCard.className = 'aero-gadget aero-gadget--offline';
    offlineCard.setAttribute('role', 'status');
    offlineCard.setAttribute('aria-live', 'polite');
    offlineCard.innerHTML = `
      <span class="offline-punto" aria-hidden="true"></span>
      <span>Sin conexión · los datos necesitan internet</span>
    `;

    function actualizarConexion() {
        offlineCard.hidden = navigator.onLine;
    }
    actualizarConexion();
    window.addEventListener('online', actualizarConexion);
    window.addEventListener('offline', actualizarConexion);

    banda.append(presenciaCard, offlineCard);
    iniciarPresencia(pintarPresencia);

    return banda;
}
