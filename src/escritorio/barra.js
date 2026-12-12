// Barra de tareas Aero Glass (estilo Windows Vista / 7), Menú Inicio de dos columnas
// y Modal de Sesión Aero.

import {
    alCambiarSesion,
    cerrarSesion,
    haySesion,
    iniciarSesion,
    usuarioActual
} from '../lib/auth.js';
import { nombreAutor } from '../lib/autores.js';
import { APPS } from './apps.js';
import { ORBE_INICIO_SVG } from './iconos.js';

function formatearHora(fecha = new Date()) {
    const hh = String(fecha.getHours()).padStart(2, '0');
    const mm = String(fecha.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

function formatearFechaCorta(fecha = new Date()) {
    const dd = String(fecha.getDate()).padStart(2, '0');
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const yyyy = fecha.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

export function crearBarraTareas({ alAbrirApp, alMostrarEscritorio = () => {} }) {
    const contenedor = document.createElement('div');
    contenedor.className = 'aero-taskbar-wrap';

    // ── Menú Inicio (Vista / 7 de dos columnas: apps en blanco + panel vidrio) ──
    const menu = document.createElement('nav');
    menu.className = 'menu-inicio';
    menu.id = 'menuInicio';
    menu.setAttribute('aria-label', 'Menú Inicio');
    menu.hidden = true;

    menu.innerHTML = `
      <div class="menu-inicio-cuerpo">
        <div class="menu-inicio-izq">
          <ul class="menu-inicio-lista" role="list"></ul>
        </div>
        <div class="menu-inicio-der">
          <div class="menu-inicio-avatar-marco" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="34" height="34">
              <circle cx="18" cy="13" r="6.5" fill="#ffffff" fill-opacity="0.96"/>
              <path d="M6.5 31 C7.5 23.5 12.5 21 18 21 C23.5 21 28.5 23.5 29.5 31 Z" fill="#ffffff" fill-opacity="0.9"/>
            </svg>
          </div>
          <div class="menu-inicio-usuario">
            <strong class="menu-inicio-nombre">Invitado</strong>
            <span class="menu-inicio-estado">Solo lectura</span>
          </div>
          <div class="menu-inicio-acciones-der">
            <button type="button" class="menu-inicio-sesion-btn">Iniciar sesión</button>
          </div>
        </div>
      </div>
    `;

    const listaApps = menu.querySelector('.menu-inicio-lista');
    for (const app of APPS) {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'menu-inicio-item';
        btn.innerHTML = `
          <span class="menu-inicio-item-icono" aria-hidden="true">${app.icono}</span>
          <span class="menu-inicio-item-texto">
            <strong>${app.nombre}</strong>
            <small>${app.descripcion}</small>
          </span>
        `;
        btn.addEventListener('click', () => {
            cerrarMenu();
            alAbrirApp(app.id, btn);
        });
        li.appendChild(btn);
        listaApps.appendChild(li);
    }

    // ── Barra de tareas inferior (cristal ahumado azul Vista / 7) ──
    const barra = document.createElement('footer');
    barra.className = 'aero-taskbar';
    barra.setAttribute('role', 'contentinfo');

    barra.innerHTML = `
      <button type="button" class="orbe-btn" aria-label="Menú Inicio" aria-expanded="false" aria-controls="menuInicio">
        ${ORBE_INICIO_SVG}
      </button>
      <div class="taskbar-activas" aria-live="polite"></div>
      <div class="taskbar-bandeja">
        <button type="button" class="taskbar-sesion-btn" aria-label="Iniciar sesión" title="Iniciar sesión">
          <span class="taskbar-sesion-icono" aria-hidden="true"></span>
          <span class="taskbar-sesion-texto">Entrar</span>
        </button>
        <div class="taskbar-reloj" aria-label="Hora actual">
          <span class="reloj-hora"></span>
          <span class="reloj-fecha"></span>
        </div>
        <button type="button" class="taskbar-peek" aria-label="Mostrar escritorio" title="Mostrar escritorio"></button>
      </div>
    `;

    const orbeBtn = barra.querySelector('.orbe-btn');
    const activasEl = barra.querySelector('.taskbar-activas');
    const sesionBarraBtn = barra.querySelector('.taskbar-sesion-btn');
    const sesionIcono = barra.querySelector('.taskbar-sesion-icono');
    const sesionTexto = barra.querySelector('.taskbar-sesion-texto');
    const peekBtn = barra.querySelector('.taskbar-peek');
    const sesionMenuBtn = menu.querySelector('.menu-inicio-sesion-btn');
    const nombreUsuarioEl = menu.querySelector('.menu-inicio-nombre');
    const estadoUsuarioEl = menu.querySelector('.menu-inicio-estado');
    const relojHoraEl = barra.querySelector('.reloj-hora');
    const relojFechaEl = barra.querySelector('.reloj-fecha');

    peekBtn.addEventListener('click', () => {
        cerrarMenu();
        alMostrarEscritorio();
    });

    // ── Modal de Login Aero Glass ────────────────────────────
    const modal = document.createElement('div');
    modal.className = 'aero-modal-backdrop';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="aero-modal" role="dialog" aria-modal="true" aria-labelledby="loginModalTitulo">
        <header class="ventana-barra">
          <div class="ventana-identidad">
            <h2 class="ventana-titulo" id="loginModalTitulo">Iniciar sesión</h2>
          </div>
          <button type="button" class="ventana-cerrar" aria-label="Cerrar ventana de sesión">
            <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
              <path d="M3.5 3.5 L12.5 12.5 M12.5 3.5 L3.5 12.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
            </svg>
          </button>
        </header>
        <div class="aero-modal-cliente">
          <form class="aero-login-form" novalidate>
            <p class="aero-login-intro">Entrá con tu cuenta para subir fotos, escribir cartas y editar juntos.</p>
            <label class="aero-campo">
              <span>Email</span>
              <input type="email" name="email" autocomplete="email" required placeholder="tu@email.com">
            </label>
            <label class="aero-campo">
              <span>Contraseña</span>
              <input type="password" name="password" autocomplete="current-password" required placeholder="••••••••">
            </label>
            <p class="aero-login-error" role="alert"></p>
            <div class="aero-login-acciones">
              <button type="button" class="aero-btn aero-btn--secundario" data-cancelar>Cancelar</button>
              <button type="submit" class="aero-btn aero-btn--primario">Entrar</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const form = modal.querySelector('.aero-login-form');
    const emailInput = form.elements.email;
    const passInput = form.elements.password;
    const errorEl = modal.querySelector('.aero-login-error');
    const cerrarModalBtn = modal.querySelector('.ventana-cerrar');
    const cancelarModalBtn = modal.querySelector('[data-cancelar]');

    function abrirModal() {
        cerrarMenu();
        modal.hidden = false;
        errorEl.textContent = '';
        emailInput.focus();
    }

    function cerrarModal() {
        modal.hidden = true;
        form.reset();
        errorEl.textContent = '';
    }

    cerrarModalBtn.addEventListener('click', cerrarModal);
    cancelarModalBtn.addEventListener('click', cerrarModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) cerrarModal();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.textContent = '';
        const email = emailInput.value.trim();
        const password = passInput.value;
        if (!email || !password) {
            errorEl.textContent = 'Completá tu email y contraseña.';
            return;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Entrando...';
        try {
            await iniciarSesion(email, password);
            cerrarModal();
        } catch (err) {
            errorEl.textContent =
                err.message === 'Invalid login credentials'
                    ? 'Email o contraseña incorrectos.'
                    : err.message;
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Entrar';
        }
    });

    // ── Menú Inicio toggle ───────────────────────────────────
    function abrirMenu() {
        menu.hidden = false;
        orbeBtn.setAttribute('aria-expanded', 'true');
        orbeBtn.classList.add('activo');
    }

    function cerrarMenu() {
        if (menu.hidden) return;
        menu.hidden = true;
        orbeBtn.setAttribute('aria-expanded', 'false');
        orbeBtn.classList.remove('activo');
    }

    orbeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (menu.hidden) abrirMenu();
        else cerrarMenu();
    });

    document.addEventListener('click', (e) => {
        if (!menu.hidden && !menu.contains(e.target) && !orbeBtn.contains(e.target)) {
            cerrarMenu();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!modal.hidden) {
            e.preventDefault();
            cerrarModal();
            return;
        }
        if (!menu.hidden) {
            e.preventDefault();
            cerrarMenu();
            orbeBtn.focus();
        }
    });

    // ── Sesión ───────────────────────────────────────────────
    async function accionarSesion() {
        if (haySesion()) {
            cerrarMenu();
            await cerrarSesion();
        } else {
            abrirModal();
        }
    }

    sesionBarraBtn.addEventListener('click', accionarSesion);
    sesionMenuBtn.addEventListener('click', accionarSesion);

    alCambiarSesion(() => {
        const logueado = haySesion();
        const nombre = nombreAutor(usuarioActual());

        nombreUsuarioEl.textContent = logueado ? (nombre ?? 'Cuenta conectada') : 'Invitado';
        estadoUsuarioEl.textContent = logueado ? 'Sesión activa' : 'Solo lectura';
        sesionMenuBtn.textContent = logueado ? 'Cerrar sesión' : 'Iniciar sesión';

        sesionTexto.textContent = logueado ? (nombre ?? 'Salir') : 'Entrar';
        sesionBarraBtn.setAttribute(
            'aria-label',
            logueado ? `Cerrar sesión (${nombre ?? 'cuenta'})` : 'Iniciar sesión'
        );
        sesionBarraBtn.title = logueado ? 'Cerrar sesión' : 'Iniciar sesión para editar';
        sesionBarraBtn.classList.toggle('logueado', logueado);

        sesionIcono.innerHTML = logueado
            ? `<svg viewBox="0 0 16 16" width="13" height="13"><rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor"/><path d="M5.5 7 V5 C5.5 3.3 6.8 2 8.5 2 C10 2 11 3 11.2 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
            : `<svg viewBox="0 0 16 16" width="13" height="13"><rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor"/><path d="M5.2 7 V5.2 C5.2 3.4 6.5 2 8 2 C9.5 2 10.8 3.4 10.8 5.2 V7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
    });

    // ── Reloj en vivo ────────────────────────────────────────
    function actualizarReloj() {
        const ahora = new Date();
        relojHoraEl.textContent = formatearHora(ahora);
        relojFechaEl.textContent = formatearFechaCorta(ahora);
    }
    actualizarReloj();
    setInterval(actualizarReloj, 15_000);

    // ── Chip de ventana activa ───────────────────────────────
    function setVentanaActiva(app) {
        if (!app) {
            activasEl.replaceChildren();
            return;
        }
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'taskbar-chip';
        chip.innerHTML = `
          <span class="taskbar-chip-icono" aria-hidden="true">${app.icono}</span>
          <span class="taskbar-chip-nombre">${app.nombre}</span>
        `;
        chip.addEventListener('click', () => alAbrirApp(app.id, chip));
        activasEl.replaceChildren(chip);
    }

    contenedor.append(menu, barra, modal);

    return {
        elemento: contenedor,
        setVentanaActiva
    };
}
