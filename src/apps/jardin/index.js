// App 09: Jardín — Pradera botánica vista desde arriba con scroll horizontal cronológico.
// Flores ilustradas en múltiples capas (hojas con nervaduras, doble corona de pétalos
// orgánicos, estambres y rocío) sobre un sendero sinuoso de piedras y pasto soleado.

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

// Especies botánicas ilustradas (doble corona de pétalos orgánicos, NO elipses planas)
const ESPECIES = [
    {
        nombre: 'peonia',
        petalos: 7,
        ext1: '#ffd6e6',
        ext2: '#e778a4',
        ext3: '#b83d70',
        int1: '#fff5f9',
        int2: '#fba8c9',
        estambre: '#f7c948'
    },
    {
        nombre: 'camelia',
        petalos: 6,
        ext1: '#ffe2d1',
        ext2: '#ee8f66',
        ext3: '#b94d29',
        int1: '#fff8f2',
        int2: '#f9b896',
        estambre: '#ffd56b'
    },
    {
        nombre: 'hortensia',
        petalos: 6,
        ext1: '#d9f0ff',
        ext2: '#6fb3e8',
        ext3: '#366da6',
        int1: '#f5fbff',
        int2: '#a6d6fa',
        estambre: '#ffe17d'
    },
    {
        nombre: 'girasol',
        petalos: 10,
        ext1: '#fff1a8',
        ext2: '#f4b62b',
        ext3: '#b87209',
        int1: '#fffbe0',
        int2: '#ffd452',
        estambre: '#7c4314'
    },
    {
        nombre: 'lila',
        petalos: 7,
        ext1: '#ebd9ff',
        ext2: '#a87ce6',
        ext3: '#683ca8',
        int1: '#fbf7ff',
        int2: '#ccb0f7',
        estambre: '#ffdf78'
    },
    {
        nombre: 'gardenia',
        petalos: 8,
        ext1: '#fffdf5',
        ext2: '#f0dfbd',
        ext3: '#c2a36e',
        int1: '#ffffff',
        int2: '#faf0d7',
        estambre: '#e8a838'
    }
];

/**
 * Genera una flor botánica ilustrada vista desde arriba con:
 * - Sombra orgánica proyectada sobre el césped
 * - 4 hojas con nervadura central y brillo solar
 * - Corona exterior de pétalos orgánicos con hendidura suave
 * - Corona interior rotada medio paso para profundidad 3D
 * - Halo de estambres y gota de rocío
 */
function crearFlorBotanicaSVG(especie, seed) {
    const gExt = `jf-ext-${seed}`;
    const gInt = `jf-int-${seed}`;
    const gHoja = `jf-hj-${seed}`;
    const n = especie.petalos;
    const paso = 360 / n;

    // Forma de pétalo orgánico acorazonado/acampanado (no elipse geométrica)
    const formaPetaloExt =
        n >= 9
            ? 'M110 110 C96 78 90 36 110 12 C130 36 124 78 110 110 Z'
            : 'M110 110 C84 82 76 34 98 16 C105 11 110 17 110 19 C110 17 115 11 122 16 C144 34 136 82 110 110 Z';

    const formaPetaloInt =
        n >= 9
            ? 'M110 110 C99 84 95 48 110 26 C125 48 121 84 110 110 Z'
            : 'M110 110 C90 86 84 48 102 30 C107 26 110 31 110 32 C110 31 113 26 118 30 C136 48 130 86 110 110 Z';

    let coronaExt = '';
    let coronaInt = '';
    let estambres = '';

    for (let i = 0; i < n; i++) {
        const ang = i * paso;
        coronaExt += `
          <path d="${formaPetaloExt}" fill="url(#${gExt})" stroke="${especie.ext3}" stroke-opacity="0.38" stroke-width="1.2" transform="rotate(${ang} 110 110)"/>
          <path d="M110 92 L110 34" stroke="${especie.ext3}" stroke-opacity="0.16" stroke-width="1.2" stroke-linecap="round" transform="rotate(${ang} 110 110)"/>`;

        const angInt = ang + paso / 2;
        coronaInt += `
          <path d="${formaPetaloInt}" fill="url(#${gInt})" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1" transform="rotate(${angInt} 110 110)"/>`;
    }

    for (let s = 0; s < 16; s++) {
        const a = s * 22.5;
        estambres += `<circle cx="110" cy="61" r="2.3" fill="${especie.estambre}" stroke="#fff8dc" stroke-width="0.6" transform="rotate(${a} 110 110)"/>`;
    }

    const angHojaBase = (seed * 53) % 360;
    const hojas = [0, 88, 185, 272]
        .map((off) => {
            const a = (angHojaBase + off) % 360;
            return `
              <g transform="rotate(${a} 110 110)">
                <path d="M110 110 C86 78 86 24 110 4 C134 24 134 78 110 110 Z" fill="url(#${gHoja})" stroke="#1d4416" stroke-opacity="0.45" stroke-width="1.3"/>
                <path d="M110 100 L110 14 M110 68 L99 52 M110 56 L121 42 M110 42 L101 30" fill="none" stroke="#c7f29e" stroke-opacity="0.52" stroke-width="1.2" stroke-linecap="round"/>
              </g>`;
        })
        .join('');

    return `
<svg class="jar-corola-svg" viewBox="0 0 220 220" aria-hidden="true">
  <defs>
    <radialGradient id="${gExt}" cx="50%" cy="22%" r="78%">
      <stop offset="0%" stop-color="${especie.ext1}"/>
      <stop offset="60%" stop-color="${especie.ext2}"/>
      <stop offset="100%" stop-color="${especie.ext3}"/>
    </radialGradient>
    <radialGradient id="${gInt}" cx="50%" cy="26%" r="76%">
      <stop offset="0%" stop-color="${especie.int1}"/>
      <stop offset="68%" stop-color="${especie.int2}"/>
      <stop offset="100%" stop-color="${especie.ext2}"/>
    </radialGradient>
    <linearGradient id="${gHoja}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#9ad968"/>
      <stop offset="52%" stop-color="#4e9436"/>
      <stop offset="100%" stop-color="#25521c"/>
    </linearGradient>
    <radialGradient id="jf-sombra-${seed}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#112b0c" stop-opacity="0.48"/>
      <stop offset="72%" stop-color="#112b0c" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#112b0c" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="114" cy="118" r="96" fill="url(#jf-sombra-${seed})"/>
  <g>${hojas}</g>
  <g>${coronaExt}</g>
  <g>${coronaInt}</g>
  <g>${estambres}</g>
  <!-- Gota de rocío sobre un pétalo -->
  <circle cx="144" cy="52" r="4.2" fill="#ffffff" fill-opacity="0.55" stroke="#ffffff" stroke-opacity="0.85" stroke-width="0.9"/>
  <circle cx="142.8" cy="50.5" r="1.4" fill="#ffffff"/>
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
          <p>Recorré el sendero hacia la derecha — cada flor guarda un recuerdo</p>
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
        <span class="jar-pista-scroll">Tocá cualquier flor para abrir el recuerdo</span>
        <button type="button" class="jar-flecha" data-dir="1" aria-label="Desplazar jardín a la derecha">Meses siguientes ›</button>
      </footer>
    `;

    const indiceEl = raiz.querySelector('.jar-indice');
    const scrollEl = raiz.querySelector('.jar-pradera-scroll');
    const pistaEl = raiz.querySelector('.jar-pradera-pista');

    const visor = crearVisorGaleria(() => listaPlanaVisor);
    raiz.appendChild(visor.elemento);
    contenedor.appendChild(raiz);

    function onWheel(e) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            scrollEl.scrollLeft += e.deltaY * 1.15;
        }
    }
    scrollEl.addEventListener('wheel', onWheel, { passive: false });

    raiz.querySelectorAll('.jar-flecha').forEach((btn) => {
        btn.addEventListener('click', () => {
            const dir = Number(btn.dataset.dir);
            scrollEl.scrollBy({
                left: dir * Math.max(280, scrollEl.clientWidth * 0.65),
                behavior: 'smooth'
            });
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

        // Sendero orgánico de piedras de jardín que corre por debajo de todas las flores
        const piedras = document.createElement('div');
        piedras.className = 'jar-sendero-piedras';
        piedras.setAttribute('aria-hidden', 'true');
        pistaEl.appendChild(piedras);

        let offsetGlobal = 0;

        grupos.forEach((grupo, idxMes) => {
            const idAncla = `jar-mes-${grupo.clave}`;

            const chipMes = document.createElement('button');
            chipMes.type = 'button';
            chipMes.className = 'jar-mes-chip';
            chipMes.textContent = grupo.etiqueta;
            chipMes.addEventListener('click', () => {
                pistaEl
                    .querySelector(`#${CSS.escape(idAncla)}`)
                    ?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
            });
            indiceEl.appendChild(chipMes);

            // Piedra / placa botánica de jardín al inicio del mes
            const letrero = document.createElement('div');
            letrero.className = 'jar-letrero-mes';
            letrero.id = idAncla;
            letrero.innerHTML = `
              <div class="jar-letrero-placa">
                <span class="jar-letrero-hoja" aria-hidden="true">✦</span>
                <strong>${grupo.etiqueta}</strong>
                <span>${grupo.items.length} ${grupo.items.length === 1 ? 'flor' : 'flores'}</span>
              </div>
            `;
            pistaEl.appendChild(letrero);

            grupo.items.forEach((item, i) => {
                const indiceVisor = offsetGlobal + i;
                const especie = ESPECIES[(idxMes * 2 + i) % ESPECIES.length];
                const niveles = [-56, 36, -24, 54, -44, 18];
                const offsetY = niveles[indiceVisor % niveles.length];
                const rot = ((indiceVisor * 11) % 15) - 7;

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
                cabeza.innerHTML = crearFlorBotanicaSVG(especie, indiceVisor);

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
