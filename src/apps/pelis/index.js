// App 12: Pelis — Netflix retro (época sobre rojo / DVD Queue 2007).
// Busca y explora en TMDB vía /api/pelis (búsqueda, recomendadas, populares, clásicos y géneros)
// y guarda la cola compartida en la tabla `movies`.

import {
    COLECCIONES_TMDB,
    GENEROS_TMDB,
    agregarPeli,
    borrarPeli,
    buscarPelisTMDB,
    cargarPelis,
    explorarPelisTMDB,
    marcarPeliVista,
    suscribirPelis,
    urlPosterTMDB
} from '../../datos/pelis.js';
import { alCambiarSesion, haySesion, usuarioActual } from '../../lib/auth.js';
import { nombreAutor } from '../../lib/autores.js';
import './pelis.css';

export async function montar(contenedor) {
    let pelis = [];
    let pestania = 'pendientes'; // 'pendientes' | 'vistas' | 'explorar'
    let resultadosTMDB = [];
    let buscando = false;
    let errorBusqueda = '';
    let tituloCatalogo = '★ Recomendadas de la semana';
    let filtroActivo = { tipo: 'coleccion', id: 'trending' }; // 'coleccion' | 'genero' | 'busqueda'
    let catalogoCargado = false;
    let avisoAgregada = '';
    let timerAviso = null;

    const raiz = document.createElement('div');
    raiz.className = 'app-pelis';

    raiz.innerHTML = `
      <!-- Cabecera clásica Netflix DVD (rojo carmesí + Bebas Neue) -->
      <header class="nfx-header">
        <div class="nfx-brand-row">
          <div class="nfx-brand">
            <span class="nfx-logo">NETFLIX</span>
            <span class="nfx-dvd-tag">DVD QUEUE</span>
          </div>
          <form class="nfx-search" aria-label="Buscar películas en TMDB">
            <input type="search" name="query" placeholder="Buscar peli en TMDB..." autocomplete="off">
            <button type="submit" class="nfx-search-btn">Buscar</button>
          </form>
        </div>

        <nav class="nfx-tabs" role="tablist" aria-label="Listas de películas">
          <button type="button" class="nfx-tab activo" data-tab="pendientes" role="tab" aria-selected="true">
            Para ver <span class="nfx-count" data-count="pendientes">0</span>
          </button>
          <button type="button" class="nfx-tab" data-tab="vistas" role="tab" aria-selected="false">
            Ya vistas <span class="nfx-count" data-count="vistas">0</span>
          </button>
          <button type="button" class="nfx-tab" data-tab="explorar" role="tab" aria-selected="false">
            Explorar catálogo
          </button>
        </nav>
      </header>

      <!-- Barra de confirmación al agregar una película -->
      <div class="nfx-aviso oculto" role="status" aria-live="polite">
        <span class="nfx-aviso-texto"></span>
        <button type="button" class="nfx-aviso-ir">Ver Para ver →</button>
      </div>

      <!-- Catálogo / Buscador TMDB (pestaña Explorar) -->
      <section class="nfx-resultados oculto" aria-label="Catálogo y búsqueda de películas" aria-live="polite">
        <div class="nfx-filtros">
          <div class="nfx-chips-fila nfx-chips-colecciones" aria-label="Colecciones destacadas">
            ${COLECCIONES_TMDB.map(
                (c, i) =>
                    `<button type="button" class="nfx-chip nfx-chip--coleccion${i === 0 ? ' activo' : ''}" data-coleccion="${c.id}">${c.nombre}</button>`
            ).join('')}
          </div>
          <div class="nfx-chips-fila nfx-chips-generos" aria-label="Explorar por género">
            ${GENEROS_TMDB.map(
                (g) =>
                    `<button type="button" class="nfx-chip nfx-chip--genero" data-genero="${g.id}">${g.nombre}</button>`
            ).join('')}
          </div>
        </div>

        <div class="nfx-resultados-head">
          <strong class="nfx-resultados-titulo">★ Recomendadas de la semana</strong>
          <button type="button" class="nfx-cerrar-busqueda">Ver mi cola →</button>
        </div>
        <div class="nfx-resultados-lista"></div>
      </section>

      <!-- Cola de sobres rojos / DVDs (pestañas Para ver / Ya vistas) -->
      <main class="nfx-cola" aria-live="polite">
        <p class="nfx-mensaje">Abriendo el catálogo de DVDs...</p>
      </main>
    `;

    const searchForm = raiz.querySelector('.nfx-search');
    const searchInput = searchForm.elements.query;
    const resultadosWrap = raiz.querySelector('.nfx-resultados');
    const resultadosTitulo = raiz.querySelector('.nfx-resultados-titulo');
    const resultadosLista = raiz.querySelector('.nfx-resultados-lista');
    const cerrarBusquedaBtn = raiz.querySelector('.nfx-cerrar-busqueda');
    const colaEl = raiz.querySelector('.nfx-cola');
    const tabs = [...raiz.querySelectorAll('.nfx-tab')];
    const chipsColeccion = [...raiz.querySelectorAll('[data-coleccion]')];
    const chipsGenero = [...raiz.querySelectorAll('[data-genero]')];
    const countPendientes = raiz.querySelector('[data-count="pendientes"]');
    const countVistas = raiz.querySelector('[data-count="vistas"]');
    const avisoEl = raiz.querySelector('.nfx-aviso');
    const avisoTextoEl = raiz.querySelector('.nfx-aviso-texto');
    const avisoIrBtn = raiz.querySelector('.nfx-aviso-ir');

    contenedor.appendChild(raiz);

    function yaEnCola(tmdbId) {
        return pelis.some((p) => p.tmdb_id === tmdbId);
    }

    function mostrarAviso(texto) {
        avisoAgregada = texto;
        avisoTextoEl.textContent = avisoAgregada;
        avisoEl.classList.remove('oculto');
        clearTimeout(timerAviso);
        timerAviso = setTimeout(() => {
            avisoEl.classList.add('oculto');
        }, 4200);
    }

    function actualizarChipsActivos() {
        chipsColeccion.forEach((b) => {
            const activo = filtroActivo.tipo === 'coleccion' && filtroActivo.id === b.dataset.coleccion;
            b.classList.toggle('activo', activo);
        });
        chipsGenero.forEach((b) => {
            const activo = filtroActivo.tipo === 'genero' && filtroActivo.id === b.dataset.genero;
            b.classList.toggle('activo', activo);
        });
    }

    function actualizarTabs() {
        tabs.forEach((t) => {
            const activo = t.dataset.tab === pestania;
            t.classList.toggle('activo', activo);
            t.setAttribute('aria-selected', String(activo));
        });

        const enExplorar = pestania === 'explorar';
        resultadosWrap.classList.toggle('oculto', !enExplorar);
        colaEl.classList.toggle('oculto', enExplorar);
    }

    function pintarResultados() {
        actualizarChipsActivos();
        resultadosLista.replaceChildren();

        if (buscando) {
            resultadosTitulo.textContent = 'Consultando catálogo TMDB...';
            resultadosLista.innerHTML = '<p class="nfx-busq-info">Cargando películas...</p>';
            return;
        }

        if (errorBusqueda) {
            resultadosTitulo.textContent = 'No se pudo cargar el catálogo';
            const p = document.createElement('p');
            p.className = 'nfx-busq-error';
            p.textContent = errorBusqueda;
            resultadosLista.appendChild(p);
            return;
        }

        resultadosTitulo.textContent = tituloCatalogo;
        if (resultadosTMDB.length === 0) {
            resultadosLista.innerHTML = '<p class="nfx-busq-info">No encontramos películas para este filtro.</p>';
            return;
        }

        const puedeAgregar = haySesion();

        for (const item of resultadosTMDB) {
            const card = document.createElement('article');
            card.className = 'nfx-res-card';

            const posterUrl = urlPosterTMDB(item.poster_path, 'w185');
            const poster = document.createElement('div');
            poster.className = 'nfx-res-poster';
            if (posterUrl) {
                const img = document.createElement('img');
                img.src = posterUrl;
                img.alt = item.title;
                img.loading = 'lazy';
                poster.appendChild(img);
            } else {
                poster.innerHTML = '<span class="nfx-sin-poster">DVD</span>';
            }

            const info = document.createElement('div');
            info.className = 'nfx-res-info';

            const tit = document.createElement('h4');
            tit.textContent = item.year ? `${item.title} (${item.year})` : item.title;

            if (item.rating) {
                const badge = document.createElement('span');
                badge.className = 'nfx-rating';
                badge.textContent = `★ ${item.rating.toFixed(1)}`;
                tit.append(' ', badge);
            }

            const syn = document.createElement('p');
            syn.textContent = item.overview || 'Sin sinopsis disponible.';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'nfx-btn-rojo';
            if (yaEnCola(item.tmdb_id)) {
                btn.textContent = 'En tu cola ✓';
                btn.disabled = true;
            } else if (!puedeAgregar) {
                btn.textContent = 'Iniciá sesión para agregar';
                btn.disabled = true;
            } else {
                btn.textContent = '+ Agregar a la cola';
                btn.addEventListener('click', () => sumarDesdeTMDB(item, btn));
            }

            info.append(tit, syn, btn);
            card.append(poster, info);
            resultadosLista.appendChild(card);
        }
    }

    function pintarCola() {
        const pendientes = pelis.filter((p) => !p.watched);
        const vistas = pelis.filter((p) => p.watched);

        countPendientes.textContent = String(pendientes.length);
        countVistas.textContent = String(vistas.length);

        const lista = pestania === 'vistas' ? vistas : pendientes;
        colaEl.replaceChildren();

        if (lista.length === 0) {
            const vacio = document.createElement('div');
            vacio.className = 'nfx-vacio-sobre';
            vacio.innerHTML = `
              <div class="nfx-sobre-icono" aria-hidden="true">NETFLIX</div>
              <h3>${pestania === 'vistas' ? 'Todavía no marcaron pelis como vistas' : 'La cola de DVDs está vacía'}</h3>
              <p>${
                  pestania === 'vistas'
                      ? 'Cuando terminen una peli, marcala como vista y queda guardada acá.'
                      : 'Buscá arriba o entrá a "Explorar catálogo" para descubrir recomendadas y géneros.'
              }</p>
              ${
                  pestania === 'pendientes'
                      ? '<button type="button" class="nfx-btn-rojo nfx-ir-explorar">Explorar recomendadas ★</button>'
                      : ''
              }
            `;
            vacio.querySelector('.nfx-ir-explorar')?.addEventListener('click', () => {
                irAExplorar();
            });
            colaEl.appendChild(vacio);
            return;
        }

        const grid = document.createElement('div');
        grid.className = 'nfx-lista-dvds';

        lista.forEach((peli, idx) => {
            const card = document.createElement('article');
            card.className = 'nfx-dvd-card' + (peli.watched ? ' vista' : '');

            const num = document.createElement('span');
            num.className = 'nfx-dvd-num';
            num.textContent = `#${idx + 1}`;

            const sobre = document.createElement('div');
            sobre.className = 'nfx-dvd-sobre';

            const posterUrl = urlPosterTMDB(peli.poster_path, 'w342');
            if (posterUrl) {
                const img = document.createElement('img');
                img.src = posterUrl;
                img.alt = peli.title;
                img.loading = 'lazy';
                img.className = 'nfx-dvd-poster';
                sobre.appendChild(img);
            } else {
                const fallback = document.createElement('div');
                fallback.className = 'nfx-dvd-fallback';
                fallback.textContent = peli.title;
                sobre.appendChild(fallback);
            }

            const cuerpo = document.createElement('div');
            cuerpo.className = 'nfx-dvd-cuerpo';

            const head = document.createElement('div');
            head.className = 'nfx-dvd-head';

            const titulo = document.createElement('h3');
            titulo.textContent = peli.title;
            head.appendChild(titulo);

            const meta = document.createElement('div');
            meta.className = 'nfx-dvd-meta';
            if (peli.year) {
                const anio = document.createElement('span');
                anio.className = 'nfx-dvd-anio';
                anio.textContent = String(peli.year);
                meta.appendChild(anio);
            }
            const autor = nombreAutor(peli.created_by);
            if (autor) {
                const tag = document.createElement('span');
                tag.className = `nfx-autor nfx-autor--${autor.toLowerCase()}`;
                tag.textContent = autor;
                meta.appendChild(tag);
            }

            const sinopsis = document.createElement('p');
            sinopsis.className = 'nfx-dvd-sinopsis';
            sinopsis.textContent = peli.overview || 'Sin sinopsis.';

            cuerpo.append(head, meta, sinopsis);

            if (haySesion()) {
                const acciones = document.createElement('div');
                acciones.className = 'nfx-dvd-acciones';

                const toggleBtn = document.createElement('button');
                toggleBtn.type = 'button';
                toggleBtn.className = 'nfx-btn-estado';
                toggleBtn.textContent = peli.watched ? 'Volver a cola' : 'Marcar vista ✓';
                toggleBtn.addEventListener('click', () => alternarVista(peli));

                const borrarBtn = document.createElement('button');
                borrarBtn.type = 'button';
                borrarBtn.className = 'nfx-btn-quitar';
                borrarBtn.textContent = 'Quitar';
                borrarBtn.addEventListener('click', () => eliminar(peli));

                acciones.append(toggleBtn, borrarBtn);
                cuerpo.appendChild(acciones);
            }

            card.append(num, sobre, cuerpo);
            grid.appendChild(card);
        });

        colaEl.appendChild(grid);
    }

    async function cargarCatalogo({ mode = null, genre = null, titulo = '' }) {
        buscando = true;
        errorBusqueda = '';
        resultadosTMDB = [];
        tituloCatalogo = titulo;
        catalogoCargado = true;
        pintarResultados();

        const { data, error } = await explorarPelisTMDB({ mode, genre });
        buscando = false;

        if (error) {
            errorBusqueda =
                'No se pudo cargar el catálogo TMDB. En producción usa /api/pelis con TMDB_TOKEN en Netlify.';
        } else {
            resultadosTMDB = data ?? [];
        }
        pintarResultados();
    }

    function irAExplorar() {
        pestania = 'explorar';
        actualizarTabs();
        if (!catalogoCargado) {
            filtroActivo = { tipo: 'coleccion', id: 'trending' };
            cargarCatalogo({ mode: 'trending', titulo: '★ Recomendadas de la semana' });
        } else {
            pintarResultados();
        }
    }

    async function cargar() {
        const { data, error } = await cargarPelis();
        if (error) {
            const faltaTabla = /relation .*movies.* does not exist|42P01|Could not find the table/i.test(
                error.message || ''
            );
            colaEl.innerHTML = `
              <div class="nfx-vacio-sobre">
                <div class="nfx-sobre-icono" aria-hidden="true">NETFLIX</div>
                <h3>${faltaTabla ? 'Falta aplicar la migración de películas' : 'No se pudo cargar la cola'}</h3>
                <p>${
                    faltaTabla
                        ? 'La migración SQL ya está lista en supabase/migrations/. Apenas se aplique aparece la cola acá.'
                        : error.message
                }</p>
                <button type="button" class="nfx-btn-rojo nfx-reintentar">Reintentar</button>
              </div>`;
            colaEl.querySelector('.nfx-reintentar')?.addEventListener('click', cargar);
            return;
        }
        pelis = data;
        pintarCola();
        if (pestania === 'explorar') pintarResultados();
    }

    async function sumarDesdeTMDB(item, btn) {
        if (!haySesion()) return;
        btn.disabled = true;
        btn.textContent = 'Agregando...';

        const temporal = {
            id: `temp-${Date.now()}`,
            ...item,
            watched: false,
            created_by: usuarioActual()
        };
        pelis = [temporal, ...pelis];
        pintarCola();

        const { data, error } = await agregarPeli(item);
        if (error) {
            pelis = pelis.filter((p) => p.id !== temporal.id);
            pintarCola();
            btn.disabled = false;
            btn.textContent = '+ Agregar a la cola';
            errorBusqueda = `No se pudo guardar: ${error.message}`;
            pintarResultados();
            return;
        }

        pelis = pelis.map((p) => (p.id === temporal.id ? data : p));
        pintarCola();
        pintarResultados();
        mostrarAviso(`"${item.title}" agregada a Para ver`);
    }

    async function alternarVista(peli) {
        if (!haySesion()) return;
        const nuevo = !peli.watched;
        peli.watched = nuevo;
        pintarCola();

        const { error } = await marcarPeliVista(peli.id, nuevo);
        if (error) {
            peli.watched = !nuevo;
            pintarCola();
        }
    }

    async function eliminar(peli) {
        if (!haySesion()) return;
        if (!window.confirm(`¿Quitar "${peli.title}" de la lista?`)) return;

        const previas = pelis;
        pelis = pelis.filter((p) => p.id !== peli.id);
        pintarCola();
        if (pestania === 'explorar') pintarResultados();

        const { error } = await borrarPeli(peli.id);
        if (error) {
            pelis = previas;
            pintarCola();
            if (pestania === 'explorar') pintarResultados();
        }
    }

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            const destino = tab.dataset.tab;
            if (destino === 'explorar') {
                irAExplorar();
                return;
            }
            pestania = destino;
            actualizarTabs();
            pintarCola();
        });
    });

    chipsColeccion.forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.coleccion;
            const col = COLECCIONES_TMDB.find((c) => c.id === id);
            filtroActivo = { tipo: 'coleccion', id };
            searchInput.value = '';
            cargarCatalogo({ mode: id, titulo: col?.nombre ?? 'Catálogo' });
        });
    });

    chipsGenero.forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.genero;
            const gen = GENEROS_TMDB.find((g) => g.id === id);
            filtroActivo = { tipo: 'genero', id };
            searchInput.value = '';
            cargarCatalogo({ genre: id, titulo: `Género · ${gen?.nombre ?? ''}` });
        });
    });

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (!q) {
            irAExplorar();
            return;
        }

        pestania = 'explorar';
        filtroActivo = { tipo: 'busqueda', id: q };
        catalogoCargado = true;
        actualizarTabs();

        buscando = true;
        errorBusqueda = '';
        resultadosTMDB = [];
        tituloCatalogo = `Resultados para "${q}"`;
        pintarResultados();

        const { data, error } = await buscarPelisTMDB(q);
        buscando = false;

        if (error) {
            errorBusqueda =
                'El buscador TMDB necesita el proxy /api/pelis con TMDB_TOKEN en Netlify.';
        } else {
            resultadosTMDB = data ?? [];
            tituloCatalogo = `${resultadosTMDB.length} resultados para "${q}"`;
        }
        pintarResultados();
    });

    cerrarBusquedaBtn.addEventListener('click', () => {
        pestania = 'pendientes';
        actualizarTabs();
        pintarCola();
    });

    avisoIrBtn.addEventListener('click', () => {
        avisoEl.classList.add('oculto');
        pestania = 'pendientes';
        actualizarTabs();
        pintarCola();
    });

    const cancelarSesion = alCambiarSesion(() => {
        pintarCola();
        if (pestania === 'explorar') pintarResultados();
    });

    actualizarTabs();
    await cargar();
    suscribirPelis(cargar);

    return () => {
        clearTimeout(timerAviso);
        cancelarSesion();
    };
}
