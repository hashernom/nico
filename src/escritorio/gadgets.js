// Gadgets Frutiger Aero sobre el escritorio:
// - Pecera Frutiger Aero interactiva (Santi y Nico)
// - Marco "Recuerdo al azar" (estilo Windows Vista Photo Slideshow)
// - Quién está ahora (Realtime Presence)
// - Aviso offline (PWA)

import { cargarFotos, suscribirFotos, urlPublica } from '../datos/fotos.js';
import { elegirSiguienteFoto, etiquetaRecuerdo, filtrarFotosParaMarco } from '../datos/marco.js';
import {
    FRASES_PECERA,
    PECERA_COLS,
    agregarToquePecera,
    avanzarPecera,
    crearEstadoPecera,
    renderizarPeceraHtml
} from '../datos/pecera.js';
import { iniciarPresencia, textoPresencia } from '../datos/presencia.js';

function crearPeceraAero() {
    const card = document.createElement('section');
    card.className = 'aero-gadget aero-gadget--pecera';
    card.setAttribute('aria-label', 'Acuario ASCII de Santi y Nico. Toca el vidrio para saludar a los peces.');
    card.setAttribute('role', 'button');
    card.tabIndex = 0;

    card.innerHTML = `
      <div class="pecera-agua">
        <div class="pecera-rayos" aria-hidden="true"></div>
        <pre class="pecera-ascii" aria-hidden="true"></pre>
        <div class="pecera-fx" aria-hidden="true"></div>
        <div class="pecera-globito" aria-live="polite"></div>
        <div class="pecera-reflejo" aria-hidden="true"></div>
        <footer class="pecera-pie">
          <span class="pecera-titulo">acuario.sn</span>
          <span class="pecera-pista">toca °oO</span>
        </footer>
      </div>
    `;

    const asciiEl = card.querySelector('.pecera-ascii');
    const fxCapa = card.querySelector('.pecera-fx');
    const globito = card.querySelector('.pecera-globito');

    const estado = crearEstadoPecera();
    let indiceFrase = 0;
    let timerGlobito = null;

    function pintar() {
        asciiEl.innerHTML = renderizarPeceraHtml(estado);
    }

    pintar();

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
        setInterval(() => {
            if (document.hidden) return;
            avanzarPecera(estado);
            pintar();
        }, 320);
    }

    function reaccionarToque(xPct, yPct) {
        const col = Math.round((xPct / 100) * (PECERA_COLS - 1));
        agregarToquePecera(estado, col);
        pintar();

        // Onda sutil en el cristal
        const onda = document.createElement('span');
        onda.className = 'pecera-onda';
        onda.style.left = `${xPct}%`;
        onda.style.top = `${yPct}%`;
        fxCapa.appendChild(onda);
        onda.addEventListener('animationend', () => onda.remove(), { once: true });

        globito.textContent = FRASES_PECERA[indiceFrase % FRASES_PECERA.length];
        indiceFrase += 1;
        globito.classList.add('visible');
        clearTimeout(timerGlobito);
        timerGlobito = setTimeout(() => globito.classList.remove('visible'), 1700);
    }

    card.addEventListener('click', (e) => {
        const rect = card.getBoundingClientRect();
        const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
        const yPct = Math.max(18, Math.min(80, ((e.clientY - rect.top) / rect.height) * 100));
        reaccionarToque(xPct, yPct);
    });

    card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            reaccionarToque(50, 48);
        }
    });

    return card;
}

function crearMarcoRecuerdo({ alAbrirApp }) {
    const card = document.createElement('section');
    card.className = 'aero-gadget aero-gadget--marco';
    card.setAttribute('aria-label', 'Recuerdo al azar de la galería');

    card.innerHTML = `
      <div class="marco-bisel">
        <span class="marco-remache r-tl" aria-hidden="true"></span>
        <span class="marco-remache r-tr" aria-hidden="true"></span>
        <span class="marco-remache r-bl" aria-hidden="true"></span>
        <span class="marco-remache r-br" aria-hidden="true"></span>

        <button type="button" class="marco-visor-btn" aria-label="Abrir galería de recuerdos">
          <div class="marco-pantalla">
            <img class="marco-img" alt="" loading="lazy" decoding="async" hidden />
            <div class="marco-estado">Cargando recuerdo…</div>
            <div class="marco-cristal" aria-hidden="true"></div>
          </div>
        </button>

        <footer class="marco-barra">
          <span class="marco-pie-texto">Recuerdo al azar</span>
          <button type="button" class="marco-btn-siguiente" title="Ver otro recuerdo" aria-label="Ver otro recuerdo">
            ↻
          </button>
        </footer>
      </div>
    `;

    const imgEl = card.querySelector('.marco-img');
    const estadoEl = card.querySelector('.marco-estado');
    const pieTextoEl = card.querySelector('.marco-pie-texto');
    const abrirBtn = card.querySelector('.marco-visor-btn');
    const siguienteBtn = card.querySelector('.marco-btn-siguiente');

    let fotos = [];
    let actual = null;
    let timerAuto = null;

    function mostrarFoto(foto) {
        if (!foto) {
            imgEl.hidden = true;
            estadoEl.hidden = false;
            estadoEl.textContent = 'Sin fotos aún';
            pieTextoEl.textContent = 'Galería';
            return;
        }
        actual = foto;
        const url = urlPublica(foto.storage_path);
        const titulo = etiquetaRecuerdo(foto);

        imgEl.classList.add('cambiando');
        const temp = new Image();
        temp.onload = () => {
            imgEl.src = url;
            imgEl.alt = titulo;
            imgEl.hidden = false;
            estadoEl.hidden = true;
            pieTextoEl.textContent = titulo;
            requestAnimationFrame(() => imgEl.classList.remove('cambiando'));
        };
        temp.onerror = () => {
            imgEl.classList.remove('cambiando');
            estadoEl.hidden = false;
            estadoEl.textContent = 'Toca para abrir Galería';
        };
        temp.src = url;
    }

    function rotarRecuerdo() {
        if (fotos.length === 0) return;
        const siguiente = elegirSiguienteFoto(fotos, actual?.id ?? null);
        mostrarFoto(siguiente);
    }

    function reiniciarAuto() {
        clearInterval(timerAuto);
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion || fotos.length <= 1) return;
        timerAuto = setInterval(rotarRecuerdo, 14000);
    }

    async function hidratar() {
        const { data, error } = await cargarFotos();
        if (error) {
            estadoEl.textContent = 'Sin conexión';
            return;
        }
        fotos = filtrarFotosParaMarco(data);
        if (!actual || !fotos.some((f) => f.id === actual.id)) {
            mostrarFoto(elegirSiguienteFoto(fotos, null));
        }
        reiniciarAuto();
    }

    siguienteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        rotarRecuerdo();
        reiniciarAuto();
    });

    abrirBtn.addEventListener('click', () => {
        alAbrirApp?.('galeria', card);
    });

    hidratar();
    suscribirFotos(() => hidratar());

    return card;
}

export function crearGadgetsAero({ alAbrirApp } = {}) {
    const banda = document.createElement('aside');
    banda.className = 'aero-gadgets';
    banda.setAttribute('aria-label', 'Gadgets del escritorio');

    // ── Dupla principal: Pecera Aero + Marco de Recuerdos ────
    const dupla = document.createElement('div');
    dupla.className = 'aero-gadgets-dupla';
    dupla.append(crearPeceraAero(), crearMarcoRecuerdo({ alAbrirApp }));

    // ── Badges de estado (Presencia + Offline) ───────────────
    const estados = document.createElement('div');
    estados.className = 'aero-gadgets-estados';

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

    estados.append(presenciaCard, offlineCard);
    banda.append(dupla, estados);
    iniciarPresencia(pintarPresencia);

    return banda;
}
