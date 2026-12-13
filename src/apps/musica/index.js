// App 11: Música — Dos diseños completamente distintos con toggle por dispositivo:
// 1. Windows Media Player 11 (retro Vista/7 azul zafiro y cromo)
// 2. Y2K Glam (reproductor portátil cromado con pedrería + collage Burn Book / Sex and the City)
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

const CLAVE_ESTILO_MUSICA = 'musica-estilo';

function leerEstiloMusica() {
    try {
        return localStorage.getItem(CLAVE_ESTILO_MUSICA) === 'diva' ? 'diva' : 'wmp';
    } catch {
        return 'wmp';
    }
}

function guardarEstiloMusica(estilo) {
    try {
        localStorage.setItem(CLAVE_ESTILO_MUSICA, estilo);
    } catch {
        // Sin localStorage
    }
}

export async function montar(contenedor) {
    let canciones = [];
    let indiceActivo = 0;
    let agregando = false;
    let estiloActual = leerEstiloMusica();

    const raiz = document.createElement('div');
    raiz.className = 'app-musica';
    raiz.dataset.estilo = estiloActual;

    const barrasViz = Array.from({ length: 18 }, (_, i) => {
        const dur = (0.75 + ((i * 19) % 11) * 0.08).toFixed(2);
        const del = (-((i * 0.13) % 1.4)).toFixed(2);
        const min = 18 + ((i * 17) % 28);
        const max = 62 + ((i * 23) % 36);
        return `<span class="wmp-bar" style="--dur:${dur}s;--del:${del}s;--min:${min}%;--max:${max}%"></span>`;
    }).join('');

    raiz.innerHTML = `
      <!-- Barra superior compartida (cambia su identidad completa según el modo) -->
      <header class="wmp-ribbon">
        <div class="wmp-brand">
          <span class="wmp-logo-dot" aria-hidden="true"></span>
          <h2 class="wmp-brand-titulo">Windows Media Player</h2>
          <span class="wmp-sub">Nuestra biblioteca</span>
        </div>
        <div class="wmp-ribbon-acciones">
          <div class="wmp-toggle" role="group" aria-label="Estilo del reproductor">
            <button type="button" class="wmp-toggle-btn" data-set-estilo="wmp">Windows Media</button>
            <button type="button" class="wmp-toggle-btn" data-set-estilo="diva">Y2K Glam ✦</button>
          </div>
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

      <!-- ═══ VISTA 1: WINDOWS MEDIA PLAYER 11 ═══ -->
      <div class="vista-wmp">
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
      </div>

      <!-- ═══ VISTA 2: Y2K GOTH MEAN GIRL · SEX AND THE CITY (ESTRUCTURA PROPIA) ═══ -->
      <div class="vista-diva">
        <div class="diva-ticker" aria-hidden="true">
          <span>✦ VIP ONLY ✦ THE BURN PLAYLIST ✦ MANHATTAN AFTER DARK ✦ Y2K GLAM ✦ NO SCRUBS ✦</span>
        </div>

        <div class="diva-scroll">
          <!-- Portada tipo revista / reproductor portátil cromado con pedrería -->
          <section class="diva-deck" aria-label="Reproductor Y2K Glam">
            <span class="diva-stud s-tl" aria-hidden="true">✦</span>
            <span class="diva-stud s-tr" aria-hidden="true">✦</span>
            <span class="diva-stud s-bl" aria-hidden="true">✦</span>
            <span class="diva-stud s-br" aria-hidden="true">✦</span>

            <div class="diva-cd-caja" aria-hidden="true">
              <div class="diva-cd">
                <div class="diva-cd-reflejo"></div>
                <div class="diva-cd-sello">
                  <span>SN</span>
                </div>
              </div>
            </div>

            <div class="diva-pantalla">
              <div class="diva-lcd-top">
                <span class="diva-lcd-badge">♥ NOW SPINNING</span>
                <span class="diva-lcd-num" data-diva-num>00 / 00</span>
              </div>
              <h3 class="diva-titulo" data-diva-titulo>Cargando mixtape...</h3>
              <blockquote class="diva-cita" data-diva-nota></blockquote>
              <div class="diva-deck-pie">
                <div class="diva-deck-nav">
                  <button type="button" class="diva-chrome-btn" data-prev aria-label="Canción anterior">«</button>
                  <button type="button" class="diva-heart-play" data-play aria-label="Escuchar canción">
                    <span>♥</span>
                    <strong>ESCUCHAR</strong>
                  </button>
                  <button type="button" class="diva-chrome-btn" data-next aria-label="Canción siguiente">»</button>
                </div>
                <span class="diva-autor-slot" data-diva-autor></span>
              </div>
            </div>
          </section>

          <!-- Collage de tarjetas Burn Book / Mixtape -->
          <section class="diva-collage-wrap" aria-label="Pistas del mixtape">
            <header class="diva-collage-head">
              <h3>The Burn Tracklist</h3>
              <span class="diva-collage-total" data-diva-total>0 tracks</span>
            </header>
            <div class="diva-collage" data-diva-lista aria-live="polite"></div>
          </section>
        </div>
      </div>
    `;

    const brandTitulo = raiz.querySelector('.wmp-brand-titulo');
    const brandSub = raiz.querySelector('.wmp-sub');
    const toggleBtns = [...raiz.querySelectorAll('[data-set-estilo]')];
    const toggleFormBtn = raiz.querySelector('[data-toggle-form]');
    const cancelarFormBtn = raiz.querySelector('[data-cancelar-form]');
    const form = raiz.querySelector('.wmp-form');
    const estadoEl = raiz.querySelector('.wmp-estado');

    // Referencias WMP 11
    const nowTitulo = raiz.querySelector('.wmp-now-titulo');
    const nowNota = raiz.querySelector('.wmp-now-nota');
    const nowMeta = raiz.querySelector('.wmp-now-meta');
    const abrirLink = raiz.querySelector('.wmp-abrir-link');
    const tracksEl = raiz.querySelector('.wmp-tracks');
    const totalEl = raiz.querySelector('.wmp-playlist-total');
    const pistaNumEl = raiz.querySelector('.wmp-pista-num');
    const vizEl = raiz.querySelector('.wmp-viz');

    // Referencias Y2K Diva
    const divaNum = raiz.querySelector('[data-diva-num]');
    const divaTitulo = raiz.querySelector('[data-diva-titulo]');
    const divaNota = raiz.querySelector('[data-diva-nota]');
    const divaAutor = raiz.querySelector('[data-diva-autor]');
    const divaTotal = raiz.querySelector('[data-diva-total]');
    const divaLista = raiz.querySelector('[data-diva-lista]');
    const divaCd = raiz.querySelector('.diva-cd');

    const prevBtns = [...raiz.querySelectorAll('[data-prev]')];
    const nextBtns = [...raiz.querySelectorAll('[data-next]')];
    const playBtns = [...raiz.querySelectorAll('[data-play]')];

    function aplicarEstilo(nuevo) {
        estiloActual = nuevo === 'diva' ? 'diva' : 'wmp';
        raiz.dataset.estilo = estiloActual;
        guardarEstiloMusica(estiloActual);
        toggleBtns.forEach((b) => {
            const activo = b.dataset.setEstilo === estiloActual;
            b.classList.toggle('activo', activo);
            b.setAttribute('aria-pressed', String(activo));
        });
        if (estiloActual === 'diva') {
            brandTitulo.textContent = 'THE BURN MIXTAPE';
            brandSub.textContent = '✦ Manhattan Goth Glam';
        } else {
            brandTitulo.textContent = 'Windows Media Player';
            brandSub.textContent = 'Nuestra biblioteca';
        }
    }

    toggleBtns.forEach((b) => {
        b.addEventListener('click', () => aplicarEstilo(b.dataset.setEstilo));
    });

    aplicarEstilo(estiloActual);
    contenedor.appendChild(raiz);

    function pintarActiva() {
        const hay = canciones.length > 0;
        if (!hay) {
            vizEl.classList.remove('activa');
            divaCd.classList.remove('girando');
            const msgTit = haySesion() ? 'Tu biblioteca está vacía' : 'Todavía no hay canciones';
            const msgNota = haySesion()
                ? 'Tocá "+ Agregar canción" arriba para sumar la primera.'
                : 'Cuando agreguen canciones aparecerán acá.';

            nowTitulo.textContent = msgTit;
            nowNota.textContent = msgNota;
            nowMeta.replaceChildren();
            abrirLink.classList.add('oculto');
            pistaNumEl.textContent = '00 / 00';

            divaTitulo.textContent = msgTit;
            divaNota.textContent = `“${msgNota}”`;
            divaAutor.textContent = '';
            divaNum.textContent = '00 / 00';

            playBtns.forEach((b) => (b.disabled = true));
            prevBtns.forEach((b) => (b.disabled = true));
            nextBtns.forEach((b) => (b.disabled = true));
            return;
        }

        indiceActivo = ((indiceActivo % canciones.length) + canciones.length) % canciones.length;
        const actual = canciones[indiceActivo];
        const destino = urlSegura(actual.url);
        const autor = nombreAutor(actual.created_by);
        const nActual = String(indiceActivo + 1).padStart(2, '0');
        const nTotal = String(canciones.length).padStart(2, '0');

        // WMP 11
        vizEl.classList.add('activa');
        nowTitulo.textContent = actual.title;
        nowNota.textContent = actual.note || 'Sin dedicatoria';
        nowMeta.replaceChildren();
        if (autor) {
            const chip = document.createElement('span');
            chip.className = `wmp-autor wmp-autor--${autor.toLowerCase()}`;
            chip.textContent = `Agregada por ${autor}`;
            nowMeta.appendChild(chip);
        }
        if (destino) {
            abrirLink.href = destino;
            abrirLink.classList.remove('oculto');
        } else {
            abrirLink.removeAttribute('href');
            abrirLink.classList.add('oculto');
        }
        pistaNumEl.textContent = `${nActual} / ${nTotal}`;

        // Y2K Diva
        divaCd.classList.add('girando');
        divaTitulo.textContent = actual.title;
        divaNota.textContent = actual.note
            ? `“${actual.note}”`
            : '“And just like that… pusimos esta canción en repeat.”';
        divaAutor.textContent = autor ? `★ Picked by ${autor}` : '';
        divaNum.textContent = `${nActual} / ${nTotal}`;

        playBtns.forEach((b) => (b.disabled = !destino));
        prevBtns.forEach((b) => (b.disabled = canciones.length <= 1));
        nextBtns.forEach((b) => (b.disabled = canciones.length <= 1));
    }

    function pintarLista() {
        const cuentaTxt = `${canciones.length} ${canciones.length === 1 ? 'pista' : 'pistas'}`;
        totalEl.textContent = cuentaTxt;
        divaTotal.textContent = `${canciones.length} ${canciones.length === 1 ? 'track' : 'tracks'}`;

        tracksEl.replaceChildren();
        divaLista.replaceChildren();

        if (canciones.length === 0) {
            tracksEl.innerHTML = '<li class="wmp-vacio">Sin pistas en la lista.</li>';
            divaLista.innerHTML = '<p class="diva-vacio">No hay tracks en el Burn Mixtape todavía.</p>';
            pintarActiva();
            return;
        }

        const puedeEditar = haySesion();

        canciones.forEach((cancion, idx) => {
            const autor = nombreAutor(cancion.created_by);
            const numStr = String(idx + 1).padStart(2, '0');
            const esActiva = idx === indiceActivo;

            // ── Fila WMP 11 ──
            const li = document.createElement('li');
            li.className = 'wmp-track-row' + (esActiva ? ' activa' : '');

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'wmp-track-btn';

            const num = document.createElement('span');
            num.className = 'wmp-track-num';
            num.textContent = numStr;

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

            if (puedeEditar) {
                const borrar = document.createElement('button');
                borrar.type = 'button';
                borrar.className = 'wmp-track-borrar';
                borrar.setAttribute('aria-label', `Borrar ${cancion.title}`);
                borrar.textContent = '×';
                borrar.addEventListener('click', () => eliminar(cancion));
                li.appendChild(borrar);
            }
            tracksEl.appendChild(li);

            // ── Tarjeta Burn Book / Collage Y2K Diva ──
            const card = document.createElement('article');
            card.className = 'diva-card' + (esActiva ? ' activa' : '');
            card.style.setProperty('--tilt', `${idx % 2 === 0 ? -0.9 : 0.85}deg`);

            const cardBtn = document.createElement('button');
            cardBtn.type = 'button';
            cardBtn.className = 'diva-card-btn';

            const sello = document.createElement('span');
            sello.className = 'diva-card-num';
            sello.textContent = `#${numStr}`;

            const cardTit = document.createElement('strong');
            cardTit.className = 'diva-card-tit';
            cardTit.textContent = cancion.title;

            const cardNota = document.createElement('p');
            cardNota.className = 'diva-card-nota';
            cardNota.textContent = cancion.note || 'VIP track';

            const cardPie = document.createElement('span');
            cardPie.className = 'diva-card-pie';
            cardPie.textContent = autor ? `💋 ${autor}` : '✦ Mixtape';

            cardBtn.append(sello, cardTit, cardNota, cardPie);
            cardBtn.addEventListener('click', () => {
                indiceActivo = idx;
                pintarLista();
            });
            card.appendChild(cardBtn);

            if (puedeEditar) {
                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'diva-card-del';
                del.setAttribute('aria-label', `Borrar ${cancion.title}`);
                del.textContent = '×';
                del.addEventListener('click', () => eliminar(cancion));
                card.appendChild(del);
            }

            divaLista.appendChild(card);
        });

        pintarActiva();
    }

    async function cargar() {
        const { data, error } = await cargarCanciones();
        if (error) {
            nowTitulo.textContent = 'No se pudo cargar la música';
            nowNota.textContent = 'Revisá tu conexión e intentá de nuevo.';
            divaTitulo.textContent = 'No se pudo cargar la música';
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

    prevBtns.forEach((b) =>
        b.addEventListener('click', () => {
            if (canciones.length <= 1) return;
            indiceActivo -= 1;
            pintarLista();
        })
    );

    nextBtns.forEach((b) =>
        b.addEventListener('click', () => {
            if (canciones.length <= 1) return;
            indiceActivo += 1;
            pintarLista();
        })
    );

    playBtns.forEach((b) =>
        b.addEventListener('click', () => {
            const actual = canciones[indiceActivo];
            const destino = urlSegura(actual?.url);
            if (destino) window.open(destino, '_blank', 'noopener,noreferrer');
        })
    );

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
