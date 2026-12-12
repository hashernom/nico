// App 06: Galería — Sala de los Retratos (Mundo Harry Potter + fotos y videos)

import {
    borrarFoto,
    cargarFotos,
    esVideo,
    ordenarFotos,
    subirMedio,
    suscribirFotos,
    urlPublica
} from '../../datos/fotos.js';
import { alCambiarSesion, haySesion } from '../../lib/auth.js';
import { nombreAutor } from '../../lib/autores.js';
import { supabase } from '../../lib/supabase.js';
import { crearVisorGaleria } from './visor.js';
import '../hp-mundo.css';
import './galeria.css';

export async function montar(contenedor) {
    const raiz = document.createElement('div');
    raiz.className = 'hp-mundo app-galeria';

    raiz.innerHTML = `
      <div class="hp-velas gal-velas" aria-hidden="true">
        <span class="hp-vela" style="left:52%;top:22px;--bob:7.2s;--bob-delay:-1s"></span>
        <span class="hp-vela" style="left:60%;top:16px;--bob:6.6s;--bob-delay:-2.5s"></span>
        <span class="hp-vela" style="left:94%;top:22px;--bob:7.5s;--bob-delay:-3.2s"></span>
      </div>

      <header class="gal-cabecera">
        <div class="gal-titulos">
          <h2>Galería de los Retratos</h2>
          <p>Recuerdos y videos enmarcados en la gran escalera</p>
        </div>
        <div class="gal-orden" role="group" aria-label="Orden de la galería">
          <button type="button" class="gal-tab activo" data-orden="album">Álbum</button>
          <button type="button" class="gal-tab" data-orden="nuevas">Más nuevas</button>
          <button type="button" class="gal-tab" data-orden="viejas">Más viejas</button>
        </div>
      </header>

      <form class="gal-form oculto" aria-label="Subir foto o video">
        <div class="gal-form-cabecera">
          <h3>Añadir recuerdo</h3>
          <span class="gal-form-pista">Fotos (se comprimen solas) o videos MP4 / WebM / MOV hasta 50 MB</span>
        </div>
        <div class="gal-form-campos">
          <label class="gal-campo gal-campo--archivo">
            <span>Archivo (foto o video)</span>
            <input type="file" name="archivo" accept="image/*,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v" required>
          </label>
          <label class="gal-campo">
            <span>Descripción</span>
            <input type="text" name="caption" placeholder="Qué momento fue..." maxlength="140">
          </label>
          <label class="gal-campo">
            <span>Fecha (opcional)</span>
            <input type="date" name="takenOn">
          </label>
        </div>
        <div class="gal-form-pie">
          <span class="gal-estado" role="status" aria-live="polite"></span>
          <button type="submit" class="gal-btn-subir">Guardar recuerdo</button>
        </div>
      </form>

      <div class="gal-grilla" aria-live="polite">
        <p class="gal-mensaje">Despertando los retratos...</p>
      </div>
    `;

    const grilla = raiz.querySelector('.gal-grilla');
    const form = raiz.querySelector('.gal-form');
    const estadoEl = raiz.querySelector('.gal-estado');
    const tabs = [...raiz.querySelectorAll('.gal-tab')];

    let fotos = [];
    let vista = [];
    let ordenActual = 'album';

    const visor = crearVisorGaleria(() => vista);
    raiz.appendChild(visor.elemento);
    contenedor.appendChild(raiz);

    function aplicarOrden() {
        vista = ordenarFotos(fotos, ordenActual);
        pintar();
    }

    function pintar() {
        grilla.replaceChildren();

        if (vista.length === 0) {
            const p = document.createElement('p');
            p.className = 'gal-mensaje';
            p.textContent = haySesion()
                ? 'Todavía no hay recuerdos. ¡Subí la primera foto o video!'
                : 'Todavía no hay recuerdos en esta galería.';
            grilla.appendChild(p);
            return;
        }

        vista.forEach((item, idx) => {
            const card = document.createElement('article');
            card.className = 'gal-retrato';

            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'gal-retrato-btn';
            boton.setAttribute(
                'aria-label',
                `${esVideo(item.storage_path) ? 'Reproducir video' : 'Ver foto'}: ${item.caption || 'Recuerdo'}`
            );

            const marco = document.createElement('div');
            marco.className = 'gal-marco';

            const url = urlPublica(item.storage_path);
            if (esVideo(item.storage_path)) {
                const video = document.createElement('video');
                video.src = url;
                video.preload = 'metadata';
                video.muted = true;
                video.playsInline = true;
                video.className = 'gal-medio';
                marco.appendChild(video);

                const badge = document.createElement('span');
                badge.className = 'gal-video-badge';
                badge.setAttribute('aria-hidden', 'true');
                badge.innerHTML = `
                  <svg viewBox="0 0 16 16" width="12" height="12"><path d="M4 2.5 L13 8 L4 13.5 Z" fill="currentColor"/></svg>
                  <span>Video</span>
                `;
                marco.appendChild(badge);
            } else {
                const img = document.createElement('img');
                img.src = url;
                img.alt = item.caption || 'Recuerdo';
                img.loading = idx < 6 ? 'eager' : 'lazy';
                img.className = 'gal-medio';
                marco.appendChild(img);
            }

            const pie = document.createElement('div');
            pie.className = 'gal-pie';

            const texto = document.createElement('span');
            texto.className = 'gal-caption';
            texto.textContent = item.caption || 'Recuerdo';
            pie.appendChild(texto);

            const autor = nombreAutor(item.created_by);
            if (autor) {
                const chip = document.createElement('span');
                chip.className = `hp-autor hp-autor--${autor.toLowerCase()}`;
                chip.textContent = autor;
                pie.appendChild(chip);
            }

            boton.append(marco, pie);
            boton.addEventListener('click', () => visor.abrir(idx));
            card.appendChild(boton);

            if (haySesion()) {
                const borrarBtn = document.createElement('button');
                borrarBtn.type = 'button';
                borrarBtn.className = 'gal-borrar';
                borrarBtn.setAttribute('aria-label', `Borrar ${item.caption || 'recuerdo'}`);
                borrarBtn.title = 'Borrar recuerdo';
                borrarBtn.innerHTML = `
                  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                    <path d="M3 4 H13 M6 4 V2.5 H10 V4 M4.5 4 L5.2 13.5 H10.8 L11.5 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                `;
                borrarBtn.addEventListener('click', () => eliminar(item));
                card.appendChild(borrarBtn);
            }

            grilla.appendChild(card);
        });
    }

    async function cargar() {
        const { data, error } = await cargarFotos();
        if (error) {
            grilla.innerHTML = `
              <div class="gal-error">
                <p>No se pudieron cargar los recuerdos.</p>
                <button type="button" class="gal-btn-reintentar">Reintentar</button>
              </div>`;
            grilla.querySelector('.gal-btn-reintentar')?.addEventListener('click', cargar);
            return;
        }
        fotos = data;
        aplicarOrden();
    }

    async function eliminar(item) {
        if (!haySesion()) return;
        if (!window.confirm(`¿Borrar "${item.caption || 'este recuerdo'}"?`)) return;

        const previas = fotos;
        fotos = fotos.filter((f) => f.id !== item.id);
        aplicarOrden();

        const { error } = await borrarFoto(item);
        if (error) {
            fotos = previas;
            aplicarOrden();
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!haySesion()) return;

        const archivo = form.elements.archivo.files[0];
        if (!archivo) return;

        const submitBtn = form.querySelector('.gal-btn-subir');
        submitBtn.disabled = true;
        estadoEl.textContent = 'Preparando...';

        try {
            const { data, error } = await subirMedio({
                archivo,
                caption: form.elements.caption.value,
                takenOn: form.elements.takenOn.value || null,
                fotosExistentes: fotos,
                alProgreso: (msg) => {
                    estadoEl.textContent = msg;
                }
            });

            if (error) throw error;

            fotos = [...fotos, data];
            aplicarOrden();
            form.reset();
            estadoEl.textContent = '¡Recuerdo guardado!';
            setTimeout(() => {
                estadoEl.textContent = '';
            }, 3000);
        } catch (err) {
            estadoEl.textContent = `Error: ${err.message}`;
        } finally {
            submitBtn.disabled = false;
        }
    });

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            if (tab.classList.contains('activo')) return;
            tabs.forEach((t) => t.classList.remove('activo'));
            tab.classList.add('activo');
            ordenActual = tab.dataset.orden;
            aplicarOrden();
        });
    });

    const cancelarSesion = alCambiarSesion(() => {
        form.classList.toggle('oculto', !haySesion());
        pintar();
    });

    await cargar();
    const canal = suscribirFotos(cargar);

    // Retratos vivos de Hogwarts: cada tanto, un retrato cobra vida con un vaivén sutil.
    const reducirMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const relojRetratos = reducirMovimiento
        ? null
        : setInterval(() => {
              const cartas = grilla.querySelectorAll('.gal-retrato');
              if (cartas.length === 0) return;
              const elegida = cartas[Math.floor(Math.random() * cartas.length)];
              elegida.classList.remove('viva');
              void elegida.offsetWidth;
              elegida.classList.add('viva');
          }, 4200);

    return () => {
        if (relojRetratos) clearInterval(relojRetratos);
        cancelarSesion();
        visor.destruir();
        if (canal) supabase.removeChannel(canal);
    };
}
