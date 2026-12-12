// Gestor de ventanas de cristal del Escritorio Aero.
// - En celular abre maximizada; en pantallas anchas abre como ventana flotante.
// - El botón "atrás" del celular cierra la ventana (history.pushState / popstate).
// - Escape cierra la ventana, respetando e.tomadoPorLightbox / e.defaultPrevented.
// - Restaura el foco al ícono que la abrió.

import { marcarVisto, setSeccionAbierta } from '../datos/novedades.js';
import { obtenerApp } from './apps.js';

export function crearGestorVentanas({ capaVentanas, alCambiarVentana = () => {} }) {
    let ventanaActiva = null; // { app, nodo, desmontar, origenFoco }
    let cerrandoPorHistorial = false;

    async function abrir(appId, origenFoco = null) {
        const app = obtenerApp(appId);
        if (!app) return;

        // Si ya está abierta la misma app, solo enfocamos su título/cerrar.
        if (ventanaActiva?.app.id === appId) {
            ventanaActiva.nodo.querySelector('.ventana-cerrar')?.focus();
            return;
        }

        if (ventanaActiva) {
            cerrarInterno({ restaurarFoco: false, quitarHistorial: false });
        }

        const dialog = document.createElement('section');
        dialog.className = 'aero-ventana';
        dialog.dataset.app = app.id;
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', `ventana-titulo-${app.id}`);

        dialog.innerHTML = `
          <header class="ventana-barra">
            <div class="ventana-identidad">
              <span class="ventana-icono" aria-hidden="true">${app.icono}</span>
              <h2 class="ventana-titulo" id="ventana-titulo-${app.id}">${app.nombre}</h2>
            </div>
            <div class="ventana-controles">
              <button type="button" class="ventana-cerrar" aria-label="Cerrar ${app.nombre}" title="Cerrar (Esc)">
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                  <path d="M3.5 3.5 L12.5 12.5 M12.5 3.5 L3.5 12.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                </svg>
              </button>
            </div>
          </header>
          <div class="ventana-cuerpo"></div>
        `;

        const cuerpo = dialog.querySelector('.ventana-cuerpo');
        const btnCerrar = dialog.querySelector('.ventana-cerrar');
        btnCerrar.addEventListener('click', () => cerrar());

        capaVentanas.replaceChildren(dialog);
        capaVentanas.classList.add('con-ventana');

        ventanaActiva = {
            app,
            nodo: dialog,
            desmontar: null,
            origenFoco: origenFoco ?? document.activeElement
        };

        setSeccionAbierta(app.id);
        if (app.conNovedades) marcarVisto(app.id);

        if (history.state?.aeroApp !== app.id) {
            history.pushState({ aeroApp: app.id }, '', `#${app.id}`);
        }

        alCambiarVentana(app);
        btnCerrar.focus();

        // Montar app (carga dinámica cuando exista el módulo en src/apps/<id>/index.js)
        if (typeof app.cargar === 'function') {
            cuerpo.innerHTML = `<div class="ventana-cargando">Abriendo ${app.nombre}...</div>`;
            try {
                const mod = await app.cargar();
                if (ventanaActiva?.app.id !== app.id) return;
                cuerpo.replaceChildren();
                const limpieza = await mod.montar(cuerpo, {
                    cerrar: () => cerrar(),
                    app
                });
                if (ventanaActiva?.app.id === app.id && typeof limpieza === 'function') {
                    ventanaActiva.desmontar = limpieza;
                }
            } catch (err) {
                console.error(`Error cargando app ${app.id}:`, err);
                cuerpo.innerHTML = `
                  <div class="ventana-placeholder">
                    <h3>No se pudo abrir ${app.nombre}</h3>
                    <p>${err.message || 'Ocurrió un error inesperado.'}</p>
                  </div>`;
            }
        } else {
            pintarEnConstruccion(cuerpo, app);
        }
    }

    function pintarEnConstruccion(cuerpo, app) {
        cuerpo.innerHTML = `
          <div class="ventana-placeholder">
            <div class="ventana-placeholder-icono" aria-hidden="true">${app.icono}</div>
            <h3>${app.nombre}</h3>
            <p class="ventana-placeholder-desc">${app.descripcion}</p>
            <p class="ventana-placeholder-mundo">Mundo visual: <strong>${app.mundo}</strong></p>
            <p class="ventana-placeholder-nota">Esta ventana ya está lista en el Escritorio Aero. En el próximo paso construimos su mundo propio acá adentro.</p>
          </div>
        `;
    }

    function cerrarInterno({ restaurarFoco = true, quitarHistorial = true } = {}) {
        if (!ventanaActiva) return;

        const { desmontar, origenFoco } = ventanaActiva;
        ventanaActiva = null;

        try {
            desmontar?.();
        } catch (err) {
            console.error('Error desmontando app:', err);
        }

        capaVentanas.replaceChildren();
        capaVentanas.classList.remove('con-ventana');
        setSeccionAbierta(null);
        alCambiarVentana(null);

        if (quitarHistorial && history.state?.aeroApp && !cerrandoPorHistorial) {
            history.back();
        }

        if (restaurarFoco && origenFoco instanceof HTMLElement && origenFoco.isConnected) {
            origenFoco.focus();
        }
    }

    function cerrar() {
        cerrarInterno({ restaurarFoco: true, quitarHistorial: true });
    }

    // Botón "atrás" del celular / navegador cierra la ventana en vez de salir del sitio.
    window.addEventListener('popstate', () => {
        if (!ventanaActiva) return;
        cerrandoPorHistorial = true;
        cerrarInterno({ restaurarFoco: true, quitarHistorial: false });
        cerrandoPorHistorial = false;
    });

    // Escape cierra la ventana, salvo que un visor interno (lightbox) ya lo haya tomado.
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!ventanaActiva) return;
        if (e.defaultPrevented || e.tomadoPorLightbox) return;
        cerrar();
    });

    // Click en el backdrop (en desktop, fuera de la ventana) cierra la ventana.
    capaVentanas.addEventListener('click', (e) => {
        if (e.target === capaVentanas && ventanaActiva) {
            cerrar();
        }
    });

    return {
        abrir,
        cerrar,
        activa: () => ventanaActiva?.app ?? null
    };
}
