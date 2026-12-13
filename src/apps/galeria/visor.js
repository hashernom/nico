// Visor (lightbox) para Galería: soporta fotos y videos, navegación con flechas,
// swipe táctil y cierre con Escape SIN cerrar la ventana del Escritorio Aero.

import { esVideo, urlPublica } from '../../datos/fotos.js';
import { nombreAutor } from '../../lib/autores.js';

export function crearVisorGaleria(obtenerLista) {
    const overlay = document.createElement('div');
    overlay.className = 'hp-visor';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Visor de recuerdos');
    overlay.hidden = true;

    overlay.innerHTML = `
      <div class="hp-visor-barra">
        <span class="hp-visor-contador"></span>
        <button type="button" class="hp-visor-cerrar" aria-label="Cerrar visor">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
      <div class="hp-visor-escenario">
        <button type="button" class="hp-visor-nav hp-visor-prev" aria-label="Recuerdo anterior">‹</button>
        <div class="hp-visor-medio"></div>
        <button type="button" class="hp-visor-nav hp-visor-next" aria-label="Recuerdo siguiente">›</button>
      </div>
      <footer class="hp-visor-pie">
        <p class="hp-visor-caption"></p>
        <div class="hp-visor-meta"></div>
      </footer>
    `;

    const contadorEl = overlay.querySelector('.hp-visor-contador');
    const medioEl = overlay.querySelector('.hp-visor-medio');
    const captionEl = overlay.querySelector('.hp-visor-caption');
    const metaEl = overlay.querySelector('.hp-visor-meta');
    const btnCerrar = overlay.querySelector('.hp-visor-cerrar');
    const btnPrev = overlay.querySelector('.hp-visor-prev');
    const btnNext = overlay.querySelector('.hp-visor-next');

    let indice = 0;
    let abierto = false;
    let touchStartX = null;

    function pausarVideoActual() {
        const vid = medioEl.querySelector('video');
        if (vid) vid.pause();
    }

    function pintar() {
        const lista = obtenerLista();
        if (!lista || lista.length === 0) {
            cerrar();
            return;
        }
        indice = ((indice % lista.length) + lista.length) % lista.length;
        const item = lista[indice];
        const url = urlPublica(item.storage_path);

        pausarVideoActual();
        medioEl.replaceChildren();

        if (esVideo(item.storage_path)) {
            const video = document.createElement('video');
            video.className = 'hp-visor-video';
            video.src = url;
            video.controls = true;
            video.playsInline = true;
            video.autoplay = true;
            medioEl.appendChild(video);
        } else {
            const img = document.createElement('img');
            img.className = 'hp-visor-img';
            img.src = url;
            img.alt = item.caption || 'Recuerdo';
            medioEl.appendChild(img);
        }

        contadorEl.textContent = `${indice + 1} / ${lista.length}`;
        captionEl.textContent = item.caption || 'Sin descripción';

        metaEl.replaceChildren();
        if (item.taken_on) {
            const fecha = document.createElement('span');
            fecha.className = 'hp-visor-fecha';
            fecha.textContent = item.taken_on;
            metaEl.appendChild(fecha);
        }
        const autor = nombreAutor(item.created_by);
        if (autor) {
            const chip = document.createElement('span');
            chip.className = `hp-autor hp-autor--${autor.toLowerCase()}`;
            chip.textContent = autor;
            metaEl.appendChild(chip);
        }

        const varios = lista.length > 1;
        btnPrev.hidden = !varios;
        btnNext.hidden = !varios;
    }

    function abrir(nuevoIndice) {
        indice = nuevoIndice;
        abierto = true;
        overlay.hidden = false;
        pintar();
        btnCerrar.focus();
    }

    function cerrar() {
        if (!abierto) return;
        pausarVideoActual();
        abierto = false;
        overlay.hidden = true;
        medioEl.replaceChildren();
    }

    function mover(delta) {
        indice += delta;
        pintar();
    }

    btnCerrar.addEventListener('click', cerrar);
    btnPrev.addEventListener('click', () => mover(-1));
    btnNext.addEventListener('click', () => mover(1));

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target === medioEl) cerrar();
    });

    overlay.addEventListener(
        'touchstart',
        (e) => {
            touchStartX = e.changedTouches[0]?.clientX ?? null;
        },
        { passive: true }
    );

    overlay.addEventListener(
        'touchend',
        (e) => {
            if (touchStartX === null) return;
            const deltaX = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
            touchStartX = null;
            if (Math.abs(deltaX) > 48) {
                mover(deltaX < 0 ? 1 : -1);
            }
        },
        { passive: true }
    );

    function onKeydown(e) {
        if (!abierto) return;
        if (e.key === 'Escape') {
            e.tomadoPorLightbox = true;
            e.preventDefault();
            cerrar();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            mover(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            mover(1);
        }
    }

    // Fase de captura para ganar siempre antes del listener de la ventana Aero.
    document.addEventListener('keydown', onKeydown, true);

    return {
        elemento: overlay,
        abrir,
        cerrar,
        destruir() {
            cerrar();
            document.removeEventListener('keydown', onKeydown, true);
        }
    };
}
