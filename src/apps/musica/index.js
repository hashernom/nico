// App 11: Música — Reproductor retro estilo Windows Media Player 11 (Vista / 7).
// Nada de iframes de terceros: cada canción abre su link seguro afuera.

import {
    borrarCancion,
    cargarCanciones,
    crearCancion,
    suscribirCanciones,
    urlSegura
} from '../../datos/canciones.js';
import { alCambiarSesion, haySesion, usuarioActual } from '../../lib/auth.js';
import { nombreAutor } from '../../lib/autores.js';
import { supabase } from '../../lib/supabase.js';
import './musica.css';

export async function montar(contenedor) {
    let canciones = [];
    let indiceActivo = 0;
    let agregando = false;

    const raiz = document.createElement('div');
    raiz.className = 'app-musica';

    // 18 barras del visualizador estilo WMP 11 "Barras y Ondas"
    const barrasViz = Array.from({ length: 18 }, (_, i) => {
        const dur = (0.75 + ((i * 19) % 11) * 0.08).toFixed(2);
        const del = (-((i * 0.13) % 1.4)).toFixed(2);
        const min = 18 + ((i * 17) % 28);
        const max = 62 + ((i * 23) % 36);
        return `<span class="wmp-bar" style="--dur:${dur}s;--del:${del}s;--min:${min}%;--max:${max}%"></span>`;
    }).join('');

    raiz.innerHTML = `
      <!-- Cinta superior WMP 11 -->
      <header class="wmp-ribbon">
        <div class="wmp-brand">
          <span class="wmp-logo-dot" aria-hidden="true"></span>
          <h2>Windows Media Player</h2>
          <span class="wmp-sub">Nuestra biblioteca</span>
        </div>
        <div class="wmp-ribbon-acciones">
          <button type="button" class="wmp-pill-btn oculto" data-toggle-form>+ Agregar canción</button>
        </div>
      </header>

      <!-- Formulario de alta (solo con sesión) -->
      <form class="wmp-form oculto" aria-label="Agregar canción">
        <div class="wmp-form-grid">
          <label class="wmp-campo">
            <span>Título y artista</span>
            <input type="text" name="title" required maxlength="140" placeholder="Ej. Yellow — Coldplay">
          </label>
          <label class="wmp-campo">
            <span>Link (Spotify, YouTube, etc.)</span>
            <input type="url" name="url" placeholder="https://...">
          </label>
          <label class="wmp-campo wmp-campo--nota">
            <span>Por qué es nuestra (opcional)</span>
            <input type="text" name="note" maxlength="200" placeholder="El recuerdo detrás de esta canción...">
          </label>
        </div>
        <div class="wmp-form-pie">
          <span class="wmp-estado" role="status" aria-live="polite"></span>
          <div class="wmp-form-btns">
            <button type="button" class="wmp-btn-sec" data-cancelar-form>Cancelar</button>
            <button type="submit" class="wmp-btn-pri">Guardar en biblioteca</button>
          </div>
        </div>
      </form>

      <!-- Cuerpo principal: Visualizador WMP 11 + Lista de reproducción -->
      <div class="wmp-cuerpo">
        <section class="wmp-escenario" aria-label="Canción seleccionada">
          <div class="wmp-viz" aria-hidden="true">
            <div class="wmp-viz-brillo"></div>
            <div class="wmp-viz-barras">${barrasViz}</div>
          </div>

          <div class="wmp-now-playing" aria-live="polite">
            <div class="wmp-disco" aria-hidden="true">
              <div class="wmp-disco-centro"></div>
            </div>
            <div class="wmp-now-info">
              <h3 class="wmp-now-titulo">Cargando biblioteca...</h3>
              <p class="wmp-now-nota"></p>
              <div class="wmp-now-meta"></div>
            </div>
            <a class="wmp-abrir-link oculto" target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                <path d="M4 2.5 L13 8 L4 13.5 Z" fill="currentColor"/>
              </svg>
              <span>Escuchar</span>
            </a>
          </div>
        </section>

        <aside class="wmp-playlist" aria-label="Lista de reproducción">
          <header class="wmp-playlist-head">
            <span>Lista de reproducción</span>
            <span class="wmp-playlist-total">0 pistas</span>
          </header>
          <ul class="wmp-tracks" aria-live="polite"></ul>
        </aside>
      </div>

      <!-- Barra de transporte inferior clásica de Windows Media Player 11 -->
      <footer class="wmp-transporte">
        <div class="wmp-barra-tiempo" aria-hidden="true">
          <div class="wmp-barra-progreso"></div>
        </div>
        <div class="wmp-controles">
          <div class="wmp-controles-izq">
            <span class="wmp-pista-num">00 / 00</span>
          </div>
          <div class="wmp-controles-centro">
            <button type="button" class="wmp-ctrl-btn" data-prev aria-label="Canción anterior" title="Anterior">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <rect x="2" y="3" width="2" height="10" fill="currentColor"/>
                <path d="M13 3 L5.5 8 L13 13 Z" fill="currentColor"/>
              </svg>
            </button>
            <button type="button" class="wmp-play-orb" data-play aria-label="Abrir canción seleccionada" title="Escuchar canción">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M8 5.5 L19 12 L8 18.5 Z" fill="currentColor"/>
              </svg>
            </button>
            <button type="button" class="wmp-ctrl-btn" data-next aria-label="Canción siguiente" title="Siguiente">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M3 3 L10.5 8 L3 13 Z" fill="currentColor"/>
                <rect x="12" y="3" width="2" height="10" fill="currentColor"/>
              </svg>
            </button>
          </div>
          <div class="wmp-controles-der" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="16" height="16">
              <path d="M3 8 H6.5 L11 4.5 V15.5 L6.5 12 H3 Z" fill="#9bd5ff"/>
              <path d="M13.5 7.2 Q16 10 13.5 12.8 M15.5 5 Q19 10 15.5 15" fill="none" stroke="#9bd5ff" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span class="wmp-vol-bar"><i></i></span>
          </div>
        </div>
      </footer>
    `;

    const toggleFormBtn = raiz.querySelector('[data-toggle-form]');
    const cancelarFormBtn = raiz.querySelector('[data-cancelar-form]');
    const form = raiz.querySelector('.wmp-form');
    const estadoEl = raiz.querySelector('.wmp-estado');
    const nowTitulo = raiz.querySelector('.wmp-now-titulo');
    const nowNota = raiz.querySelector('.wmp-now-nota');
    const nowMeta = raiz.querySelector('.wmp-now-meta');
    const abrirLink = raiz.querySelector('.wmp-abrir-link');
    const tracksEl = raiz.querySelector('.wmp-tracks');
    const totalEl = raiz.querySelector('.wmp-playlist-total');
    const pistaNumEl = raiz.querySelector('.wmp-pista-num');
    const btnPrev = raiz.querySelector('[data-prev]');
    const btnNext = raiz.querySelector('[data-next]');
    const btnPlay = raiz.querySelector('[data-play]');
    const vizEl = raiz.querySelector('.wmp-viz');

    contenedor.appendChild(raiz);

    function pintarActiva() {
        if (canciones.length === 0) {
            vizEl.classList.remove('activa');
            nowTitulo.textContent = haySesion()
                ? 'Tu biblioteca está vacía'
                : 'Todavía no hay canciones';
            nowNota.textContent = haySesion()
                ? 'Tocá "+ Agregar canción" arriba para sumar la primera.'
                : 'Cuando agreguen canciones aparecerán acá.';
            nowMeta.replaceChildren();
            abrirLink.classList.add('oculto');
            pistaNumEl.textContent = '00 / 00';
            btnPlay.disabled = true;
            btnPrev.disabled = true;
            btnNext.disabled = true;
            return;
        }

        indiceActivo = ((indiceActivo % canciones.length) + canciones.length) % canciones.length;
        const actual = canciones[indiceActivo];
        const destino = urlSegura(actual.url);

        vizEl.classList.add('activa');
        nowTitulo.textContent = actual.title;
        nowNota.textContent = actual.note || 'Sin dedicatoria';
        nowMeta.replaceChildren();

        const autor = nombreAutor(actual.created_by);
        if (autor) {
            const chip = document.createElement('span');
            chip.className = `wmp-autor wmp-autor--${autor.toLowerCase()}`;
            chip.textContent = `Agregada por ${autor}`;
            nowMeta.appendChild(chip);
        }

        if (destino) {
            abrirLink.href = destino;
            abrirLink.classList.remove('oculto');
            btnPlay.disabled = false;
        } else {
            abrirLink.removeAttribute('href');
            abrirLink.classList.add('oculto');
            btnPlay.disabled = true;
        }

        const nActual = String(indiceActivo + 1).padStart(2, '0');
        const nTotal = String(canciones.length).padStart(2, '0');
        pistaNumEl.textContent = `${nActual} / ${nTotal}`;
        btnPrev.disabled = canciones.length <= 1;
        btnNext.disabled = canciones.length <= 1;
    }

    function pintarLista() {
        totalEl.textContent = `${canciones.length} ${canciones.length === 1 ? 'pista' : 'pistas'}`;
        tracksEl.replaceChildren();

        if (canciones.length === 0) {
            const li = document.createElement('li');
            li.className = 'wmp-vacio';
            li.textContent = 'Sin pistas en la lista.';
            tracksEl.appendChild(li);
            pintarActiva();
            return;
        }

        canciones.forEach((cancion, idx) => {
            const li = document.createElement('li');
            li.className = 'wmp-track-row' + (idx === indiceActivo ? ' activa' : '');

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'wmp-track-btn';

            const num = document.createElement('span');
            num.className = 'wmp-track-num';
            num.textContent = String(idx + 1).padStart(2, '0');

            const info = document.createElement('span');
            info.className = 'wmp-track-info';

            const tit = document.createElement('strong');
            tit.textContent = cancion.title;
            info.appendChild(tit);

            if (cancion.note) {
                const nt = document.createElement('small');
                nt.textContent = cancion.note;
                info.appendChild(nt);
            }

            const autor = nombreAutor(cancion.created_by);
            if (autor) {
                const tag = document.createElement('span');
                tag.className = `wmp-autor-mini wmp-autor--${autor.toLowerCase()}`;
                tag.textContent = autor;
                btn.append(num, info, tag);
            } else {
                btn.append(num, info);
            }

            btn.addEventListener('click', () => {
                indiceActivo = idx;
                pintarLista();
            });

            li.appendChild(btn);

            if (haySesion()) {
                const borrar = document.createElement('button');
                borrar.type = 'button';
                borrar.className = 'wmp-track-borrar';
                borrar.setAttribute('aria-label', `Borrar ${cancion.title}`);
                borrar.textContent = '×';
                borrar.addEventListener('click', () => eliminar(cancion));
                li.appendChild(borrar);
            }

            tracksEl.appendChild(li);
        });

        pintarActiva();
    }

    async function cargar() {
        const { data, error } = await cargarCanciones();
        if (error) {
            nowTitulo.textContent = 'No se pudo cargar la música';
            nowNota.textContent = 'Revisá tu conexión e intentá de nuevo.';
            tracksEl.innerHTML =
                '<li class="wmp-vacio"><button type="button" class="wmp-btn-pri wmp-reintentar">Reintentar</button></li>';
            tracksEl.querySelector('.wmp-reintentar')?.addEventListener('click', cargar);
            return;
        }
        canciones = data;
        pintarLista();
    }

    async function eliminar(cancion) {
        if (!haySesion()) return;
        if (!window.confirm(`¿Borrar "${cancion.title}"?`)) return;

        const previas = canciones;
        canciones = canciones.filter((c) => c.id !== cancion.id);
        pintarLista();

        const { error } = await borrarCancion(cancion.id);
        if (error) {
            canciones = previas;
            pintarLista();
        }
    }

    toggleFormBtn.addEventListener('click', () => {
        agregando = !agregando;
        form.classList.toggle('oculto', !agregando);
        if (agregando) form.elements.title.focus();
    });

    cancelarFormBtn.addEventListener('click', () => {
        agregando = false;
        form.classList.add('oculto');
    });

    btnPrev.addEventListener('click', () => {
        if (canciones.length <= 1) return;
        indiceActivo -= 1;
        pintarLista();
    });

    btnNext.addEventListener('click', () => {
        if (canciones.length <= 1) return;
        indiceActivo += 1;
        pintarLista();
    });

    btnPlay.addEventListener('click', () => {
        const actual = canciones[indiceActivo];
        const destino = urlSegura(actual?.url);
        if (destino) {
            window.open(destino, '_blank', 'noopener,noreferrer');
        }
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!haySesion()) return;

        const title = form.elements.title.value.trim();
        const url = form.elements.url.value.trim();
        const note = form.elements.note.value.trim();
        if (!title) return;

        if (url && !urlSegura(url)) {
            estadoEl.textContent = 'El link tiene que empezar con http:// o https://';
            return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        estadoEl.textContent = 'Guardando...';

        const temporal = {
            id: `temp-${Date.now()}`,
            title,
            url: url || null,
            note: note || null,
            created_by: usuarioActual()
        };
        canciones = [...canciones, temporal];
        indiceActivo = canciones.length - 1;
        pintarLista();

        const { data, error } = await crearCancion({ title, url, note });
        submitBtn.disabled = false;

        if (error) {
            canciones = canciones.filter((c) => c.id !== temporal.id);
            pintarLista();
            estadoEl.textContent = `Error: ${error.message}`;
            return;
        }

        canciones = canciones.map((c) => (c.id === temporal.id ? data : c));
        pintarLista();
        form.reset();
        agregando = false;
        form.classList.add('oculto');
        estadoEl.textContent = '';
    });

    const cancelarSesion = alCambiarSesion(() => {
        const logueado = haySesion();
        toggleFormBtn.classList.toggle('oculto', !logueado);
        if (!logueado) {
            agregando = false;
            form.classList.add('oculto');
        }
        pintarLista();
    });

    await cargar();
    const canal = suscribirCanciones(cargar);

    return () => {
        cancelarSesion();
        if (canal) supabase.removeChannel(canal);
    };
}
