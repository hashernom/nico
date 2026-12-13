// App 06: Galería — Gran Escalera de los Retratos (Mundo Harry Potter + fotos y videos)
// Default: de más nueva a más vieja. Incluye captura directa de foto/video y subida rápida.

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

function hoyISO() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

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
          <button type="button" class="gal-tab activo" data-orden="nuevas">Más nuevas</button>
          <button type="button" class="gal-tab" data-orden="album">Álbum</button>
          <button type="button" class="gal-tab" data-orden="viejas">Más viejas</button>
        </div>
      </header>

      <!-- Acciones rápidas de captura / subida inmediata (solo con sesión) -->
      <section class="gal-captura oculto" aria-label="Tomar o subir recuerdos">
        <div class="gal-captura-botones">
          <button type="button" class="gal-accion-btn" data-accion="foto">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M3 6.5 A2 2 0 0 1 5 4.5 H6.6 L7.8 3 H12.2 L13.4 4.5 H15 A2 2 0 0 1 17 6.5 V15 A2 2 0 0 1 15 17 H5 A2 2 0 0 1 3 15 Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
              <circle cx="10" cy="10.5" r="3.1" fill="none" stroke="currentColor" stroke-width="1.6"/>
            </svg>
            <span>Tomar foto</span>
          </button>
          <button type="button" class="gal-accion-btn" data-accion="video">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <rect x="2.5" y="5" width="10.5" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>
              <path d="M13 8.2 L17.5 5.8 V14.2 L13 11.8 Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
            </svg>
            <span>Grabar video</span>
          </button>
          <button type="button" class="gal-accion-btn gal-accion-btn--subir" data-accion="subir">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M10 13.5 V4 M6.2 7.8 L10 4 L13.8 7.8 M3.5 13.5 V15.5 A1.5 1.5 0 0 0 5 17 H15 A1.5 1.5 0 0 0 16.5 15.5 V13.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>Subir foto / video</span>
          </button>
        </div>

        <input type="file" class="gal-input-oculto" data-input="foto" accept="image/*" capture="environment">
        <input type="file" class="gal-input-oculto" data-input="video" accept="video/*" capture="environment">
        <input type="file" class="gal-input-oculto" data-input="subir" accept="image/*,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v">

        <form class="gal-form oculto" aria-label="Confirmar y guardar recuerdo">
          <div class="gal-preview-fila">
            <div class="gal-preview-caja"></div>
            <div class="gal-form-campos">
              <label class="gal-campo">
                <span>Descripción (opcional)</span>
                <input type="text" name="caption" placeholder="Qué momento fue..." maxlength="140">
              </label>
              <label class="gal-campo">
                <span>Fecha</span>
                <input type="date" name="takenOn">
              </label>
            </div>
          </div>
          <div class="gal-form-pie">
            <span class="gal-estado" role="status" aria-live="polite"></span>
            <div class="gal-form-acciones">
              <button type="button" class="gal-btn-cancelar">Cancelar</button>
              <button type="submit" class="gal-btn-subir">Guardar recuerdo</button>
            </div>
          </div>
        </form>
      </section>

      <div class="gal-grilla" aria-live="polite">
        <p class="gal-mensaje">Despertando los retratos...</p>
      </div>
    `;

    const grilla = raiz.querySelector('.gal-grilla');
    const seccionCaptura = raiz.querySelector('.gal-captura');
    const form = raiz.querySelector('.gal-form');
    const previewCaja = raiz.querySelector('.gal-preview-caja');
    const estadoEl = raiz.querySelector('.gal-estado');
    const btnCancelar = raiz.querySelector('.gal-btn-cancelar');
    const tabs = [...raiz.querySelectorAll('.gal-tab')];
    const inputsCaptura = {
        foto: raiz.querySelector('[data-input="foto"]'),
        video: raiz.querySelector('[data-input="video"]'),
        subir: raiz.querySelector('[data-input="subir"]')
    };

    let fotos = [];
    let vista = [];
    let ordenActual = 'nuevas';
    let archivoPendiente = null;
    let previewUrl = null;

    const visor = crearVisorGaleria(() => vista);
    raiz.appendChild(visor.elemento);
    contenedor.appendChild(raiz);

    function limpiarPreview() {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }
        archivoPendiente = null;
        previewCaja.replaceChildren();
        form.reset();
        form.classList.add('oculto');
        Object.values(inputsCaptura).forEach((inp) => {
            inp.value = '';
        });
    }

    function seleccionarArchivo(archivo) {
        if (!archivo) return;
        if (previewUrl) URL.revokeObjectURL(previewUrl);

        archivoPendiente = archivo;
        previewUrl = URL.createObjectURL(archivo);
        previewCaja.replaceChildren();

        const esVid = Boolean(archivo.type?.startsWith('video/')) || esVideo(archivo.name);
        if (esVid) {
            const vid = document.createElement('video');
            vid.src = previewUrl;
            vid.muted = true;
            vid.playsInline = true;
            vid.controls = true;
            vid.className = 'gal-preview-medio';
            previewCaja.appendChild(vid);
        } else {
            const img = document.createElement('img');
            img.src = previewUrl;
            img.alt = 'Vista previa del recuerdo';
            img.className = 'gal-preview-medio';
            previewCaja.appendChild(img);
        }

        form.elements.takenOn.value = hoyISO();
        estadoEl.textContent = '';
        form.classList.remove('oculto');
        form.elements.caption.focus();
    }

    raiz.querySelectorAll('[data-accion]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!haySesion()) return;
            inputsCaptura[btn.dataset.accion]?.click();
        });
    });

    Object.values(inputsCaptura).forEach((inp) => {
        inp.addEventListener('change', () => {
            const archivo = inp.files?.[0];
            if (archivo) seleccionarArchivo(archivo);
        });
    });

    btnCancelar.addEventListener('click', () => {
        estadoEl.textContent = '';
        limpiarPreview();
    });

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
                ? 'Todavía no hay recuerdos. ¡Tomá o subí la primera foto o video!'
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
        if (!haySesion() || !archivoPendiente) return;

        const submitBtn = form.querySelector('.gal-btn-subir');
        submitBtn.disabled = true;
        btnCancelar.disabled = true;
        estadoEl.textContent = 'Preparando...';

        try {
            const { data, error } = await subirMedio({
                archivo: archivoPendiente,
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
            limpiarPreview();
        } catch (err) {
            estadoEl.textContent = `Error: ${err.message}`;
        } finally {
            submitBtn.disabled = false;
            btnCancelar.disabled = false;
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
        const logueado = haySesion();
        seccionCaptura.classList.toggle('oculto', !logueado);
        if (!logueado) limpiarPreview();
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
        limpiarPreview();
        cancelarSesion();
        visor.destruir();
        if (canal) supabase.removeChannel(canal);
    };
}
