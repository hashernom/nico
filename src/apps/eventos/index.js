// App 07: Eventos — Tablón de Pelican Town (Pixel Art Stardew Valley)

import {
    borrarEvento,
    cargarEventos,
    crearEvento,
    ordenarEventos,
    suscribirEventos
} from '../../datos/eventos.js';
import { alCambiarSesion, haySesion, usuarioActual } from '../../lib/auth.js';
import { nombreAutor } from '../../lib/autores.js';
import { supabase } from '../../lib/supabase.js';
import '../stardew-mundo.css';
import './eventos.css';

// Sprites pixel art dibujados en SVG crispEdges (Junimos, Estrella, Corazón, Stardrop)
const JUNIMO_VERDE_SVG = `
<svg class="sdv-sprite" viewBox="0 0 16 16" width="32" height="32" aria-hidden="true">
  <rect x="7" y="1" width="2" height="2" fill="#3b1f0d"/>
  <rect x="9" y="2" width="2" height="2" fill="#5da62a"/>
  <rect x="5" y="4" width="6" height="1" fill="#3b1f0d"/>
  <rect x="3" y="5" width="10" height="7" fill="#7be045"/>
  <rect x="4" y="5" width="8" height="2" fill="#a8f570"/>
  <rect x="2" y="6" width="1" height="5" fill="#3b1f0d"/>
  <rect x="13" y="6" width="1" height="5" fill="#3b1f0d"/>
  <rect x="4" y="12" width="8" height="1" fill="#3b1f0d"/>
  <rect x="5" y="8" width="2" height="2" fill="#231208"/>
  <rect x="9" y="8" width="2" height="2" fill="#231208"/>
  <rect x="4" y="10" width="1" height="1" fill="#ff9eb5"/>
  <rect x="11" y="10" width="1" height="1" fill="#ff9eb5"/>
  <rect x="4" y="13" width="2" height="2" fill="#3b1f0d"/>
  <rect x="10" y="13" width="2" height="2" fill="#3b1f0d"/>
</svg>`;

const JUNIMO_ROSA_SVG = `
<svg class="sdv-sprite" viewBox="0 0 16 16" width="32" height="32" aria-hidden="true">
  <rect x="7" y="1" width="2" height="2" fill="#3b1f0d"/>
  <rect x="5" y="2" width="2" height="2" fill="#5da62a"/>
  <rect x="5" y="4" width="6" height="1" fill="#3b1f0d"/>
  <rect x="3" y="5" width="10" height="7" fill="#ff8db8"/>
  <rect x="4" y="5" width="8" height="2" fill="#ffb8d4"/>
  <rect x="2" y="6" width="1" height="5" fill="#3b1f0d"/>
  <rect x="13" y="6" width="1" height="5" fill="#3b1f0d"/>
  <rect x="4" y="12" width="8" height="1" fill="#3b1f0d"/>
  <rect x="5" y="8" width="2" height="2" fill="#231208"/>
  <rect x="9" y="8" width="2" height="2" fill="#231208"/>
  <rect x="4" y="13" width="2" height="2" fill="#3b1f0d"/>
  <rect x="10" y="13" width="2" height="2" fill="#3b1f0d"/>
</svg>`;

const PIN_SPRITES = [
    // Estrella dorada Stardew
    `<svg class="sdv-sprite" viewBox="0 0 12 12" width="22" height="22" aria-hidden="true">
      <rect x="5" y="1" width="2" height="10" fill="#ffd83b"/>
      <rect x="1" y="5" width="10" height="2" fill="#ffd83b"/>
      <rect x="3" y="3" width="6" height="6" fill="#ffeb75"/>
      <rect x="4" y="4" width="2" height="2" fill="#ffffff"/>
    </svg>`,
    // Corazón pixel
    `<svg class="sdv-sprite" viewBox="0 0 12 12" width="22" height="22" aria-hidden="true">
      <rect x="2" y="2" width="3" height="3" fill="#e85a5a"/>
      <rect x="7" y="2" width="3" height="3" fill="#e85a5a"/>
      <rect x="1" y="3" width="10" height="4" fill="#e85a5a"/>
      <rect x="2" y="7" width="8" height="2" fill="#d13b3b"/>
      <rect x="4" y="9" width="4" height="2" fill="#d13b3b"/>
      <rect x="3" y="3" width="2" height="1" fill="#ffb8b8"/>
    </svg>`,
    // Stardrop púrpura
    `<svg class="sdv-sprite" viewBox="0 0 12 12" width="22" height="22" aria-hidden="true">
      <rect x="5" y="1" width="2" height="2" fill="#68c437"/>
      <rect x="4" y="3" width="4" height="2" fill="#b768e8"/>
      <rect x="2" y="5" width="8" height="3" fill="#9b4dca"/>
      <rect x="3" y="8" width="6" height="2" fill="#7c34ab"/>
      <rect x="4" y="4" width="2" height="2" fill="#e3b8ff"/>
    </svg>`
];

export async function montar(contenedor) {
    let eventos = [];

    const raiz = document.createElement('div');
    raiz.className = 'sdv-mundo app-eventos';

    raiz.innerHTML = `
      <header class="sdv-ev-cielo">
        <div class="sdv-ev-cartel sdv-panel">
          <span class="sdv-junimo sdv-junimo--izq">${JUNIMO_VERDE_SVG}</span>
          <div class="sdv-ev-titulos">
            <h2>Tablón de Eventos</h2>
            <p>Nuestros hitos en Pelican Town</p>
          </div>
          <span class="sdv-junimo sdv-junimo--der">${JUNIMO_ROSA_SVG}</span>
        </div>
      </header>

      <div class="sdv-ev-pradera">
        <form class="sdv-ev-form sdv-panel oculto" aria-label="Agregar evento">
          <h3>Nuevo recuerdo en el calendario</h3>
          <div class="sdv-ev-campos">
            <label class="sdv-ev-campo">
              <span>Momento</span>
              <input type="text" name="title" required maxlength="140" placeholder="Ej. Primer viaje juntos">
            </label>
            <label class="sdv-ev-campo sdv-ev-campo--fecha">
              <span>Fecha (opcional)</span>
              <input type="date" name="happenedOn">
            </label>
          </div>
          <div class="sdv-ev-form-pie">
            <span class="sdv-ev-estado" role="status" aria-live="polite"></span>
            <button type="submit" class="sdv-btn">Clavar en el tablón</button>
          </div>
        </form>

        <ol class="sdv-timeline" aria-live="polite">
          <li class="sdv-mensaje">Cargando el calendario...</li>
        </ol>
      </div>
    `;

    const listaEl = raiz.querySelector('.sdv-timeline');
    const form = raiz.querySelector('.sdv-ev-form');
    const estadoEl = raiz.querySelector('.sdv-ev-estado');

    contenedor.appendChild(raiz);

    function pintar() {
        listaEl.replaceChildren();

        if (eventos.length === 0) {
            const li = document.createElement('li');
            li.className = 'sdv-mensaje sdv-panel';
            li.textContent = haySesion()
                ? 'Todavía no hay eventos. ¡Agregá el primero!'
                : 'Todavía no hay eventos cargados.';
            listaEl.appendChild(li);
            return;
        }

        eventos.forEach((ev, idx) => {
            const li = document.createElement('li');
            li.className = 'sdv-ev-item';

            const pin = document.createElement('div');
            pin.className = 'sdv-ev-pin';
            pin.innerHTML = PIN_SPRITES[idx % PIN_SPRITES.length];

            const tarjeta = document.createElement('article');
            tarjeta.className = 'sdv-ev-card sdv-panel';

            const cuerpo = document.createElement('div');
            cuerpo.className = 'sdv-ev-cuerpo';

            const titulo = document.createElement('h3');
            titulo.className = 'sdv-ev-nombre';
            titulo.textContent = ev.title;

            const meta = document.createElement('div');
            meta.className = 'sdv-ev-meta';

            const fecha = document.createElement('span');
            fecha.className = 'sdv-ev-fecha';
            fecha.textContent = ev.happened_on ?? 'Sin fecha';
            meta.appendChild(fecha);

            const autor = nombreAutor(ev.created_by);
            if (autor) {
                const chip = document.createElement('span');
                chip.className = `sdv-autor sdv-autor--${autor.toLowerCase()}`;
                chip.textContent = autor;
                meta.appendChild(chip);
            }

            cuerpo.append(titulo, meta);
            tarjeta.appendChild(cuerpo);

            if (haySesion()) {
                const borrarBtn = document.createElement('button');
                borrarBtn.type = 'button';
                borrarBtn.className = 'sdv-btn sdv-btn--rojo sdv-ev-borrar';
                borrarBtn.setAttribute('aria-label', `Borrar evento ${ev.title}`);
                borrarBtn.textContent = '×';
                borrarBtn.addEventListener('click', () => eliminar(ev));
                tarjeta.appendChild(borrarBtn);
            }

            li.append(pin, tarjeta);
            listaEl.appendChild(li);
        });
    }

    async function cargar() {
        const { data, error } = await cargarEventos();
        if (error) {
            listaEl.innerHTML = `
              <li class="sdv-mensaje sdv-panel">
                <p>No se pudieron cargar los eventos.</p>
                <button type="button" class="sdv-btn sdv-reintentar">Reintentar</button>
              </li>`;
            listaEl.querySelector('.sdv-reintentar')?.addEventListener('click', cargar);
            return;
        }
        eventos = data;
        pintar();
    }

    async function eliminar(ev) {
        if (!haySesion()) return;
        if (!window.confirm(`¿Borrar "${ev.title}"?`)) return;

        const previos = eventos;
        eventos = eventos.filter((e) => e.id !== ev.id);
        pintar();

        const { error } = await borrarEvento(ev.id);
        if (error) {
            eventos = previos;
            pintar();
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!haySesion()) return;

        const title = form.elements.title.value.trim();
        if (!title) return;
        const happenedOn = form.elements.happenedOn.value || null;

        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        estadoEl.textContent = 'Guardando...';

        const temporal = {
            id: `temp-${Date.now()}`,
            title,
            happened_on: happenedOn,
            created_by: usuarioActual()
        };
        eventos = ordenarEventos([...eventos, temporal]);
        pintar();

        const { data, error } = await crearEvento({ title, happenedOn });
        submitBtn.disabled = false;

        if (error) {
            eventos = eventos.filter((ev) => ev.id !== temporal.id);
            pintar();
            estadoEl.textContent = `Error: ${error.message}`;
            return;
        }

        eventos = ordenarEventos(eventos.map((ev) => (ev.id === temporal.id ? data : ev)));
        pintar();
        form.reset();
        estadoEl.textContent = '¡Evento guardado!';
        setTimeout(() => {
            estadoEl.textContent = '';
        }, 2500);
    });

    const cancelarSesion = alCambiarSesion(() => {
        form.classList.toggle('oculto', !haySesion());
        pintar();
    });

    await cargar();
    const canal = suscribirEventos(cargar);

    return () => {
        cancelarSesion();
        if (canal) supabase.removeChannel(canal);
    };
}
