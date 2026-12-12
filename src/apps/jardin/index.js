// App 09: Jardín — Pradera botánica vista desde arriba con scroll horizontal cronológico.
// Cada recuerdo (foto o video) florece como una flor ilustrada (NO pixel art)
// con pétalos radiales, hojas y el recuerdo en el centro de la flor.

import {
    agruparPorMes,
    cargarFotos,
    esVideo,
    suscribirFotos,
    urlPublica
} from '../../datos/fotos.js';
import { nombreAutor } from '../../lib/autores.js';
import { supabase } from '../../lib/supabase.js';
import { crearVisorGaleria } from '../galeria/visor.js';
import '../hp-mundo.css';
import '../galeria/galeria.css';
import './jardin.css';

// Especies botánicas ilustradas (vista cenital / top-down, suaves, NO pixel art)
const ESPECIES = [
    {
        nombre: 'cerezo',
        petalos: 6,
        c1: '#fff4f8',
        c2: '#f7a1c4',
        c3: '#dc6896',
        anillo: '#f9d776'
    },
    {
        nombre: 'margarita',
        petalos: 8,
        c1: '#ffffff',
        c2: '#fff0c2',
        c3: '#e7c676',
        anillo: '#f4a236'
    },
    {
        nombre: 'lavanda',
        petalos: 6,
        c1: '#f8f2ff',
        c2: '#c9a6f7',
        c3: '#8e63cf',
        anillo: '#ffe082'
    },
    {
        nombre: 'nomeolvides',
        petalos: 5,
        c1: '#f0f9ff',
        c2: '#89cef5',
        c3: '#4a98cc',
        anillo: '#ffd966'
    },
    {
        nombre: 'camelia',
        petalos: 7,
        c1: '#fff3ec',
        c2: '#f8b28c',
        c3: '#d8754b',
        anillo: '#ffe38a'
    },
    {
        nombre: 'girasol',
        petalos: 8,
        c1: '#fff8cf',
        c2: '#ffd452',
        c3: '#e09a1e',
        anillo: '#8a5018'
    }
];

/**
 * Genera el SVG de una flor vista desde arriba (hojas + pétalos radiales con
 * degradado botánico + anillo de estambres) que rodea el centro circular del recuerdo.
 */
function crearCorolaSVG(especie, seed) {
    const idGrad = `jpet-${seed}`;
    const idHoja = `jhoja-${seed}`;
    const n = especie.petalos;

    let petalosSVG = '';
    for (let i = 0; i < n; i++) {
        const ang = (360 / n) * i;
        petalosSVG += `
          <ellipse
            cx="100"
            cy="42"
            rx="${n >= 8 ? 20 : 25}"
            ry="38"
            fill="url(#${idGrad})"
            stroke="${especie.c3}"
            stroke-opacity="0.35"
            stroke-width="1.2"
            transform="rotate(${ang} 100 100)"
          />`;
    }

    // 3 hojas asomando detrás de los pétalos en ángulos orgánicos
    const angBase = (seed * 47) % 360;
    const hojasSVG = [0, 125, 245]
        .map((offset) => {
            const a = (angBase + offset) % 360;
            return `
              <path
                d="M100 100 C84 64 82 26 100 8 C118 26 116 64 100 100 Z"
                fill="url(#${idHoja})"
                stroke="#2f5e24"
                stroke-opacity="0.35"
                stroke-width="1.2"
                transform="rotate(${a} 100 100)"
              />`;
        })
        .join('');

    return `
<svg class="jar-corola-svg" viewBox="0 0 200 200" aria-hidden="true">
  <defs>
    <radialGradient id="${idGrad}" cx="50%" cy="22%" r="78%">
      <stop offset="0%" stop-color="${especie.c1}"/>
      <stop offset="68%" stop-color="${especie.c2}"/>
      <stop offset="100%" stop-color="${especie.c3}"/>
    </radialGradient>
    <linearGradient id="${idHoja}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8ccf61"/>
      <stop offset="65%" stop-color="#4e9436"/>
      <stop offset="100%" stop-color="#2c5e1f"/>
    </linearGradient>
  </defs>
  <g class="jar-hojas">${hojasSVG}</g>
  <g class="jar-petalos">${petalosSVG}</g>
  <circle cx="100" cy="100" r="46" fill="${especie.anillo}" fill-opacity="0.92" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2"/>
</svg>`;
}

export async function montar(contenedor) {
    let fotos = [];
    let listaPlanaVisor = [];

    const raiz = document.createElement('div');
    raiz.className = 'app-jardin';

    raiz.innerHTML = `
      <header class="jar-barra">
        <div class="jar-titulos">
          <h2>Jardín de Recuerdos</h2>
          <p>Deslizá hacia la derecha para recorrer cada flor en el tiempo</p>
        </div>
        <nav class="jar-indice" aria-label="Saltar a un mes"></nav>
      </header>

      <div class="jar-pradera-scroll" tabindex="0" aria-label="Jardín horizontal cronológico de flores">
        <div class="jar-pradera-pista" aria-live="polite">
          <p class="jar-mensaje">Regando el jardín...</p>
        </div>
      </div>

      <footer class="jar-controles">
        <button type="button" class="jar-flecha" data-dir="-1" aria-label="Desplazar jardín a la izquierda">‹ Meses anteriores</button>
        <span class="jar-pista-scroll">Tocá una flor para abrir el recuerdo</span>
        <button type="button" class="jar-flecha" data-dir="1" aria-label="Desplazar jardín a la derecha">Meses siguientes ›</button>
      </footer>
    `;

    const indiceEl = raiz.querySelector('.jar-indice');
    const scrollEl = raiz.querySelector('.jar-pradera-scroll');
    const pistaEl = raiz.querySelector('.jar-pradera-pista');

    const visor = crearVisorGaleria(() => listaPlanaVisor);
    raiz.appendChild(visor.elemento);
    contenedor.appendChild(raiz);

    // Rueda vertical del mouse desplaza horizontalmente en desktop
    function onWheel(e) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            scrollEl.scrollLeft += e.deltaY * 1.15;
        }
    }
    scrollEl.addEventListener('wheel', onWheel, { passive: false });

    // Botones de desplazamiento suave
    raiz.querySelectorAll('.jar-flecha').forEach((btn) => {
        btn.addEventListener('click', () => {
            const dir = Number(btn.dataset.dir);
            scrollEl.scrollBy({ left: dir * Math.max(260, scrollEl.clientWidth * 0.65), behavior: 'smooth' });
        });
    });

    function pintar() {
        indiceEl.replaceChildren();
        pistaEl.replaceChildren();

        const grupos = agruparPorMes(fotos);
        listaPlanaVisor = grupos.flatMap((g) => g.items);

        if (grupos.length === 0) {
            pistaEl.innerHTML = '<p class="jar-mensaje">Todavía no hay flores plantadas en el jardín.</p>';
            return;
        }

        let offsetGlobal = 0;

        grupos.forEach((grupo, idxMes) => {
            const idAncla = `jar-mes-${grupo.clave}`;

            const chipMes = document.createElement('button');
            chipMes.type = 'button';
            chipMes.className = 'jar-mes-chip';
            chipMes.textContent = grupo.etiqueta;
            chipMes.addEventListener('click', () => {
                const target = pistaEl.querySelector(`#${CSS.escape(idAncla)}`);
                target?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
            });
            indiceEl.appendChild(chipMes);

            // Cartel botánico de madera clavado en el pasto al inicio de cada mes
            const letrero = document.createElement('div');
            letrero.className = 'jar-letrero-mes';
            letrero.id = idAncla;
            letrero.innerHTML = `
              <div class="jar-letrero-tabla">
                <strong>${grupo.etiqueta}</strong>
                <span>${grupo.items.length} ${grupo.items.length === 1 ? 'flor' : 'flores'}</span>
              </div>
              <span class="jar-letrero-estaca" aria-hidden="true"></span>
            `;
            pistaEl.appendChild(letrero);

            // Cada recuerdo florece como una flor vista desde arriba a lo largo del sendero
            grupo.items.forEach((item, i) => {
                const indiceVisor = offsetGlobal + i;
                const especie = ESPECIES[(idxMes + i) % ESPECIES.length];
                // Altura orgánica alternada (arriba / medio / abajo) para formar un cantero natural
                const niveles = [-44, 24, -18, 46, -34, 14];
                const offsetY = niveles[indiceVisor % niveles.length];
                const rot = ((indiceVisor * 7) % 11) - 5;

                const florBtn = document.createElement('button');
                florBtn.type = 'button';
                florBtn.className = 'jar-flor-hito';
                florBtn.style.setProperty('--y', `${offsetY}px`);
                florBtn.style.setProperty('--rot', `${rot}deg`);
                florBtn.setAttribute(
                    'aria-label',
                    `${esVideo(item.storage_path) ? 'Ver video' : 'Ver foto'}: ${item.caption || grupo.etiqueta}`
                );

                const cabeza = document.createElement('div');
                cabeza.className = 'jar-flor-cabeza';
                cabeza.innerHTML = crearCorolaSVG(especie, indiceVisor);

                const centro = document.createElement('div');
                centro.className = 'jar-flor-centro';

                const url = urlPublica(item.storage_path);
                if (esVideo(item.storage_path)) {
                    const vid = document.createElement('video');
                    vid.src = url;
                    vid.preload = 'metadata';
                    vid.muted = true;
                    vid.playsInline = true;
                    vid.className = 'jar-flor-medio';
                    centro.appendChild(vid);

                    const play = document.createElement('span');
                    play.className = 'jar-flor-play';
                    play.setAttribute('aria-hidden', 'true');
                    play.textContent = '▶';
                    centro.appendChild(play);
                } else {
                    const img = document.createElement('img');
                    img.src = url;
                    img.alt = item.caption || 'Recuerdo';
                    img.loading = indiceVisor < 8 ? 'eager' : 'lazy';
                    img.className = 'jar-flor-medio';
                    centro.appendChild(img);
                }

                cabeza.appendChild(centro);

                // Etiqueta botánica bajo la flor
                const etiqueta = document.createElement('span');
                etiqueta.className = 'jar-flor-etiqueta';

                const titulo = document.createElement('span');
                titulo.className = 'jar-flor-caption';
                titulo.textContent = item.caption || grupo.etiqueta;
                etiqueta.appendChild(titulo);

                const meta = document.createElement('span');
                meta.className = 'jar-flor-meta';
                const autor = nombreAutor(item.created_by);
                const fechaTexto = item.taken_on ? item.taken_on.slice(5) : '';
                meta.textContent = [fechaTexto, autor].filter(Boolean).join(' · ');
                if (meta.textContent) etiqueta.appendChild(meta);

                florBtn.append(cabeza, etiqueta);
                florBtn.addEventListener('click', () => visor.abrir(indiceVisor));
                pistaEl.appendChild(florBtn);
            });

            offsetGlobal += grupo.items.length;
        });
    }

    async function cargar() {
        const { data, error } = await cargarFotos();
        if (error) {
            pistaEl.innerHTML = `
              <div class="jar-error">
                <p>No se pudo cargar el jardín.</p>
                <button type="button" class="jar-reintentar">Reintentar</button>
              </div>`;
            pistaEl.querySelector('.jar-reintentar')?.addEventListener('click', cargar);
            return;
        }
        fotos = data;
        pintar();
    }

    await cargar();
    const canal = suscribirFotos(cargar);

    return () => {
        scrollEl.removeEventListener('wheel', onWheel);
        visor.destruir();
        if (canal) supabase.removeChannel(canal);
    };
}
