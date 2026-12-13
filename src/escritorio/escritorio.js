// Orquestador del Escritorio Aero (shell principal).
// Monta fondo, gadgets, grilla de apps con insignias de novedades, gestor de ventanas y barra de tareas.

import { alCambiarNovedades, inicializarPrimeraVez } from '../datos/novedades.js';
import { APPS } from './apps.js';
import { crearBarraTareas } from './barra.js';
import { crearFondoAero } from './fondo.js';
import { crearGadgetsAero } from './gadgets.js';
import { crearGestorVentanas } from './ventanas.js';
import './escritorio.css';

export function montarEscritorio(raiz) {
    inicializarPrimeraVez();

    raiz.innerHTML = '';
    raiz.className = 'escritorio-aero';

    const fondo = crearFondoAero();
    const superficie = document.createElement('div');
    superficie.className = 'aero-superficie';

    // ── Grilla de íconos del escritorio ──────────────────────
    const grilla = document.createElement('section');
    grilla.className = 'aero-grilla';
    grilla.setAttribute('aria-label', 'Aplicaciones del escritorio');

    const botonesPorApp = new Map();

    const capaVentanas = document.createElement('div');
    capaVentanas.className = 'aero-capa-ventanas';

    let barraApi = null;
    const ventanas = crearGestorVentanas({
        capaVentanas,
        alCambiarVentana: (app) => {
            barraApi?.setVentanaActiva(app);
            superficie.classList.toggle('con-ventana-abierta', Boolean(app));
        }
    });

    const gadgets = crearGadgetsAero({
        alAbrirApp: (appId, origen) => ventanas.abrir(appId, origen)
    });

    barraApi = crearBarraTareas({
        alAbrirApp: (appId, origen) => ventanas.abrir(appId, origen),
        alMostrarEscritorio: () => ventanas.cerrar()
    });

    for (const app of APPS) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'aero-app-icono';
        boton.dataset.app = app.id;
        boton.setAttribute('aria-label', app.nombre);

        boton.innerHTML = `
          <span class="aero-app-figura">
            ${app.icono}
            <span class="aero-app-insignia" aria-hidden="true"></span>
          </span>
          <span class="aero-app-etiqueta">${app.nombre}</span>
        `;

        boton.addEventListener('click', () => ventanas.abrir(app.id, boton));
        grilla.appendChild(boton);
        botonesPorApp.set(app.id, { boton, app });
    }

    // Insignias de novedades en tiempo real
    alCambiarNovedades((mapa) => {
        for (const [appId, { boton, app }] of botonesPorApp) {
            const hay = Boolean(mapa[appId]);
            boton.classList.toggle('tiene-novedad', hay);
            boton.setAttribute(
                'aria-label',
                hay ? `${app.nombre} · hay algo nuevo` : app.nombre
            );
        }
    });

    superficie.append(gadgets, grilla);
    raiz.append(fondo, superficie, capaVentanas, barraApi.elemento);

    return { ventanas };
}
