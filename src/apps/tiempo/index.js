// App 05: Tiempo — Gran Comedor de Hogwarts (velas flotantes + pergamino oficial sellado en lacre)
// Conserva FECHA_INICIO (4 de abril de 2025) y el contador de casados pausado en cero.

import { DURACION_CERO, FECHA_INICIO, estadoContador } from '../../datos/tiempo.js';
import '../hp-mundo.css';
import './tiempo.css';

const UNIDADES = [
    ['meses', 'Meses'],
    ['dias', 'Días'],
    ['horas', 'Horas'],
    ['minutos', 'Min'],
    ['segundos', 'Seg']
];

const VELAS = [
    { left: '4%', top: '16%', bob: '6.8s', delay: '-1.2s', flick: '1.05s' },
    { left: '10%', top: '34%', bob: '8.1s', delay: '-3.4s', flick: '1.3s' },
    { left: '6%', top: '62%', bob: '7.4s', delay: '-2.1s', flick: '0.95s' },
    { left: '90%', top: '18%', bob: '7.9s', delay: '-0.8s', flick: '1.15s' },
    { left: '94%', top: '42%', bob: '6.5s', delay: '-4.0s', flick: '1.25s' },
    { left: '89%', top: '68%', bob: '7.2s', delay: '-2.6s', flick: '1.0s' }
];

function rellenarCajas(contenedor, datos) {
    for (const [clave] of UNIDADES) {
        const nodo = contenedor.querySelector(`[data-unidad="${clave}"]`);
        if (!nodo) continue;
        const val = datos[clave] ?? 0;
        nodo.textContent =
            clave === 'meses' || clave === 'dias' ? String(val) : String(val).padStart(2, '0');
    }
}

function crearGrillaUnidades() {
    const grilla = document.createElement('div');
    grilla.className = 'tiempo-unidades';
    for (const [clave, etiqueta] of UNIDADES) {
        const celda = document.createElement('div');
        celda.className = 'tiempo-celda';
        celda.innerHTML = `
          <span class="tiempo-valor" data-unidad="${clave}">0</span>
          <span class="tiempo-etiqueta">${etiqueta}</span>
        `;
        grilla.appendChild(celda);
    }
    return grilla;
}

export function montar(contenedor) {
    const raiz = document.createElement('div');
    raiz.className = 'hp-mundo app-tiempo';

    const velasHTML = VELAS.map(
        (v) =>
            `<span class="hp-vela" style="left:${v.left};top:${v.top};--bob:${v.bob};--bob-delay:${v.delay};--flick:${v.flick}"></span>`
    ).join('');

    raiz.innerHTML = `
      <div class="hp-velas" aria-hidden="true">${velasHTML}</div>

      <div class="tiempo-escena">
        <header class="tiempo-cabecera">
          <h2 class="tiempo-titulo">Crónica del Tiempo</h2>
          <p class="tiempo-subtitulo">El reloj de arena que nunca se detiene desde el 4 de abril de 2025</p>
        </header>

        <!-- Pergamino principal con sello de lacre -->
        <article class="tiempo-pergamino" aria-label="Tiempo desde que nos conocimos">
          <div class="tiempo-pergamino-borde">
            <div class="tiempo-pergamino-cabecera">
              <h3>Desde que nos conocimos</h3>
              <span class="tiempo-romano">IV · IV · MMXXV</span>
            </div>
            <div class="tiempo-slot" data-slot="inicio"></div>
            <p class="tiempo-leyenda">“Después de todo este tiempo — Siempre.”</p>
          </div>
          <div class="tiempo-lacre" aria-hidden="true">
            <span class="tiempo-lacre-marca">S<i>·</i>N</span>
          </div>
        </article>

        <!-- Registro secundario en roble y latón: Casados (en espera) -->
        <article class="tiempo-roble" aria-label="Contador de casados en espera">
          <div class="tiempo-roble-cabecera">
            <h3>Casados</h3>
            <span class="tiempo-espera-tag">En pausa · aguardando el juramento</span>
          </div>
          <div class="tiempo-slot" data-slot="casados"></div>
        </article>
      </div>
    `;

    const slotInicio = raiz.querySelector('[data-slot="inicio"]');
    const slotCasados = raiz.querySelector('[data-slot="casados"]');

    const grillaInicio = crearGrillaUnidades();
    const grillaCasados = crearGrillaUnidades();

    slotInicio.appendChild(grillaInicio);
    slotCasados.appendChild(grillaCasados);

    rellenarCajas(grillaCasados, DURACION_CERO);

    function actualizar() {
        rellenarCajas(grillaInicio, estadoContador(FECHA_INICIO));
    }

    actualizar();
    const timer = setInterval(actualizar, 1000);

    contenedor.appendChild(raiz);

    return () => {
        clearInterval(timer);
    };
}
