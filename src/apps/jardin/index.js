// App 09: Jardín — Calendario cronológico ilustrado de fotos (NO pixel art).
// Agrupa las fotos y videos de `photos` por mes como un jardín botánico que florece.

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

// Paletas botánicas por estación/mes (flores ilustradas suaves, sin pixel art)
const PALETAS_FLOR = [
    { petalo1: '#ffe6f0', petalo2: '#f48fb1', centro: '#f9c74f' }, // flor de cerezo
    { petalo1: '#fff4cc', petalo2: '#f6bd60', centro: '#9c5221' }, // girasol suave
    { petalo1: '#efe5ff', petalo2: '#b388eb', centro: '#ffd166' }, // lavanda
    { petalo1: '#e0f4ff', petalo2: '#72b5e8', centro: '#ffe082' }, // nomeolvides
    { petalo1: '#ffeae0', petalo2: '#f29e74', centro: '#d97706' }  // camelia durazno
];

function florIlustradaSVG(indice) {
    const p = PALETAS_FLOR[indice % PALETAS_FLOR.length];
    const gid = `jflor-${indice}`;
    return `
<svg class="jar-flor-svg" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
  <defs>
    <radialGradient id="${gid}" cx="35%" cy="30%" r="72%">
      <stop offset="0%" stop-color="${p.petalo1}"/>
      <stop offset="100%" stop-color="${p.petalo2}"/>
    </radialGradient>
  </defs>
  <path d="M18 48 C10 44 10 35 19 35 C23 35 26 40 28 45 Z" fill="#81b267"/>
  <path d="M46 48 C54 44 54 35 45 35 C41 35 38 40 36 45 Z" fill="#6b9e52"/>
  <circle cx="32" cy="18" r="10.5" fill="url(#${gid})"/>
  <circle cx="20.5" cy="26.5" r="10.5" fill="url(#${gid})"/>
  <circle cx="43.5" cy="26.5" r="10.5" fill="url(#${gid})"/>
  <circle cx="25" cy="39.5" r="10.5" fill="url(#${gid})"/>
  <circle cx="39" cy="39.5" r="10.5" fill="url(#${gid})"/>
  <circle cx="32" cy="29.5" r="7.5" fill="${p.centro}" stroke="#fffdf5" stroke-width="1.5"/>
</svg>`;
}

export async function montar(contenedor) {
    let fotos = [];
    let listaPlanaVisor = [];

    const raiz = document.createElement('div');
    raiz.className = 'app-jardin';

    raiz.innerHTML = `
      <header class="jar-cabecera">
        <div class="jar-cabecera-deco" aria-hidden="true">
          ${florIlustradaSVG(0)}
          ${florIlustradaSVG(3)}
        </div>
        <h2>Jardín de Recuerdos</h2>
        <p>Cada mes florece con las fotos y videos que fuimos guardando</p>
        <nav class="jar-indice" aria-label="Saltar a un mes"></nav>
      </header>

      <div class="jar-sendero" aria-live="polite">
        <p class="jar-mensaje">Regando el jardín...</p>
      </div>
    `;

    const indiceEl = raiz.querySelector('.jar-indice');
    const senderoEl = raiz.querySelector('.jar-sendero');

    const visor = crearVisorGaleria(() => listaPlanaVisor);
    raiz.appendChild(visor.elemento);
    contenedor.appendChild(raiz);

    function pintar() {
        indiceEl.replaceChildren();
        senderoEl.replaceChildren();

        const grupos = agruparPorMes(fotos);
        listaPlanaVisor = grupos.flatMap((g) => g.items);

        if (grupos.length === 0) {
            senderoEl.innerHTML = '<p class="jar-mensaje">Todavía no hay flores plantadas en el jardín.</p>';
            return;
        }

        let offsetGlobal = 0;

        grupos.forEach((grupo, idxMes) => {
            const idAncla = `jar-mes-${grupo.clave}`;

            // Píldora de salto rápido arriba
            const chipMes = document.createElement('button');
            chipMes.type = 'button';
            chipMes.className = 'jar-mes-chip';
            chipMes.textContent = grupo.etiqueta;
            chipMes.addEventListener('click', () => {
                raiz.querySelector(`#${CSS.escape(idAncla)}`)?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            });
            indiceEl.appendChild(chipMes);

            // Capítulo botánico del mes
            const seccion = document.createElement('section');
            seccion.className = 'jar-capitulo';
            seccion.id = idAncla;

            const cabeceraMes = document.createElement('div');
            cabeceraMes.className = 'jar-mes-head';
            cabeceraMes.innerHTML = `
              <span class="jar-mes-flor">${florIlustradaSVG(idxMes)}</span>
              <div>
                <h3>${grupo.etiqueta}</h3>
                <span class="jar-mes-conteo">${grupo.items.length} ${grupo.items.length === 1 ? 'recuerdo' : 'recuerdos'}</span>
              </div>
            `;

            const cama = document.createElement('div');
            cama.className = 'jar-cama';

            grupo.items.forEach((item, i) => {
                const indiceVisor = offsetGlobal + i;
                const tarjeta = document.createElement('button');
                tarjeta.type = 'button';
                tarjeta.className = 'jar-brote';
                tarjeta.setAttribute(
                    'aria-label',
                    `${esVideo(item.storage_path) ? 'Ver video' : 'Ver foto'}: ${item.caption || grupo.etiqueta}`
                );

                const marco = document.createElement('div');
                marco.className = 'jar-brote-marco';

                const url = urlPublica(item.storage_path);
                if (esVideo(item.storage_path)) {
                    const vid = document.createElement('video');
                    vid.src = url;
                    vid.preload = 'metadata';
                    vid.muted = true;
                    vid.playsInline = true;
                    vid.className = 'jar-brote-medio';
                    marco.appendChild(vid);

                    const badge = document.createElement('span');
                    badge.className = 'jar-video-tag';
                    badge.textContent = '▶ Video';
                    marco.appendChild(badge);
                } else {
                    const img = document.createElement('img');
                    img.src = url;
                    img.alt = item.caption || 'Recuerdo del jardín';
                    img.loading = indiceVisor < 8 ? 'eager' : 'lazy';
                    img.className = 'jar-brote-medio';
                    marco.appendChild(img);
                }

                const pie = document.createElement('div');
                pie.className = 'jar-brote-pie';

                const cap = document.createElement('span');
                cap.className = 'jar-brote-caption';
                cap.textContent = item.caption || 'Recuerdo';
                pie.appendChild(cap);

                const autor = nombreAutor(item.created_by);
                if (autor) {
                    const tag = document.createElement('span');
                    tag.className = `jar-autor jar-autor--${autor.toLowerCase()}`;
                    tag.textContent = autor;
                    pie.appendChild(tag);
                }

                tarjeta.append(marco, pie);
                tarjeta.addEventListener('click', () => visor.abrir(indiceVisor));
                cama.appendChild(tarjeta);
            });

            offsetGlobal += grupo.items.length;
            seccion.append(cabeceraMes, cama);
            senderoEl.appendChild(seccion);
        });
    }

    async function cargar() {
        const { data, error } = await cargarFotos();
        if (error) {
            senderoEl.innerHTML = `
              <div class="jar-error">
                <p>No se pudo cargar el jardín.</p>
                <button type="button" class="jar-reintentar">Reintentar</button>
              </div>`;
            senderoEl.querySelector('.jar-reintentar')?.addEventListener('click', cargar);
            return;
        }
        fotos = data;
        pintar();
    }

    await cargar();
    const canal = suscribirFotos(cargar);

    return () => {
        visor.destruir();
        if (canal) supabase.removeChannel(canal);
    };
}
