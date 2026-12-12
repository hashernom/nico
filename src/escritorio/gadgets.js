// Gadgets Frutiger Aero estilo Windows Vista / 7 Sidebar:
// 1. Visitas del mes (barras líquidas glossy con destello animado Santi / Nico)
// 2. Quién está ahora (Realtime Presence)

import { alCambiarSesion } from '../lib/auth.js';
import {
    MESES,
    cargarVisitasDelMes,
    registrarVisitaUnaVez,
    suscribirVisitas
} from '../datos/visitas.js';
import { iniciarPresencia, textoPresencia } from '../datos/presencia.js';

export function crearGadgetsAero() {
    const banda = document.createElement('aside');
    banda.className = 'aero-gadgets';
    banda.setAttribute('aria-label', 'Gadgets del escritorio');

    // ── Gadget 1: Visitas del mes ────────────────────────────
    const visitasCard = document.createElement('section');
    visitasCard.className = 'aero-gadget aero-gadget--visitas';
    const mesInicial = MESES[new Date().getMonth()];
    visitasCard.innerHTML = `
      <header class="gadget-header">
        <span class="gadget-titulo">Visitas · ${mesInicial}</span>
      </header>
      <div class="gadget-visitas-filas" aria-live="polite">
        <p class="gadget-cargando">Cargando visitas...</p>
      </div>
    `;

    const filasEl = visitasCard.querySelector('.gadget-visitas-filas');
    const tituloVisitasEl = visitasCard.querySelector('.gadget-titulo');

    function pintarVisitas(resumen, mes) {
        if (mes) tituloVisitasEl.textContent = `Visitas · ${mes}`;
        filasEl.replaceChildren();

        for (const item of resumen) {
            const fila = document.createElement('div');
            fila.className = `visita-fila visita-fila--${item.nombre.toLowerCase()}`;

            const nombre = document.createElement('span');
            nombre.className = 'visita-nombre';
            nombre.textContent = item.nombre;

            const porcentaje = item.cantidad === 0 ? 0 : Math.max(10, Math.round(item.proporcion * 100));

            const barra = document.createElement('div');
            barra.className = 'visita-barra-vista';
            barra.setAttribute('role', 'img');
            barra.setAttribute(
                'aria-label',
                `${item.nombre} entró ${item.cantidad} ${item.cantidad === 1 ? 'vez' : 'veces'} en ${mes}`
            );

            const relleno = document.createElement('div');
            relleno.className = 'visita-relleno';
            relleno.style.width = `${porcentaje}%`;
            barra.appendChild(relleno);

            const conteo = document.createElement('span');
            conteo.className = 'visita-conteo';
            conteo.textContent = String(item.cantidad);

            fila.append(nombre, barra, conteo);
            filasEl.appendChild(fila);
        }
    }

    async function refrescarVisitas() {
        const { resumen, mes, error } = await cargarVisitasDelMes();
        if (error || !resumen) {
            filasEl.innerHTML = '<p class="gadget-error">Sin conexión a visitas</p>';
            return;
        }
        pintarVisitas(resumen, mes);
    }

    // ── Gadget 2: Quién está ahora ───────────────────────────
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

    // ── Gadget 3: Aviso offline (PWA) ────────────────────────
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

    banda.append(visitasCard, presenciaCard, offlineCard);

    // Arrancar datos en vivo
    alCambiarSesion(async (sesion) => {
        if (sesion?.user?.id) {
            await registrarVisitaUnaVez(sesion.user.id);
        }
        refrescarVisitas();
    });

    suscribirVisitas(refrescarVisitas);
    iniciarPresencia(pintarPresencia);

    return banda;
}
