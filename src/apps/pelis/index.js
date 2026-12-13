// App 12: Pelis — Netflix retro (época sobre rojo / DVD Queue 2007).
// Busca en TMDB vía /api/pelis y guarda la cola compartida en la tabla `movies`.

import {
    agregarPeli,
    borrarPeli,
    buscarPelisTMDB,
    cargarPelis,
    marcarPeliVista,
    suscribirPelis,
    urlPosterTMDB
} from '../../datos/pelis.js';
import { alCambiarSesion, haySesion, usuarioActual } from '../../lib/auth.js';
import { nombreAutor } from '../../lib/autores.js';
import { supabase } from '../../lib/supabase.js';
import './pelis.css';

export async function montar(contenedor) {
    let pelis = [];
    let pestania = 'pendientes'; // 'pendientes' | 'vistas'
    let resultadosTMDB = [];
    let buscando = false;
    let errorBusqueda = '';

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
        </nav>
      </header>

      <!-- Bandeja de resultados de TMDB -->
      <section class="nfx-resultados oculto" aria-label="Resultados de búsqueda" aria-live="polite">
        <div class="nfx-resultados-head">
          <strong class="nfx-resultados-titulo">Resultados de catálogo</strong>
          <button type="button" class="nfx-cerrar-busqueda">Cerrar búsqueda ×</button>
        </div>
        <div class="nfx-resultados-lista"></div>
      </section>

      <!-- Cola de sobres rojos / DVDs -->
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
    const countPendientes = raiz.querySelector('[data-count="pendientes"]');
    const countVistas = raiz.querySelector('[data-count="vistas"]');

    contenedor.appendChild(raiz);

    function yaEnCola(tmdbId) {
        return pelis.some((p) => p.tmdb_id === tmdbId);
    }

    function pintarResultados() {
        if (!buscando && resultadosTMDB.length === 0 && !errorBusqueda) {
            resultadosWrap.classList.add('oculto');
            return;
        }

        resultadosWrap.classList.remove('oculto');
        resultadosLista.replaceChildren();

        if (buscando) {
            resultadosTitulo.textContent = 'Buscando en TMDB...';
            resultadosLista.innerHTML = '<p class="nfx-busq-info">Consultando el catálogo...</p>';
            return;
        }

        if (errorBusqueda) {
            resultadosTitulo.textContent = 'No se pudo buscar';
            const p = document.createElement('p');
            p.className = 'nfx-busq-error';
            p.textContent = errorBusqueda;
            resultadosLista.appendChild(p);
            return;
        }

        resultadosTitulo.textContent = `${resultadosTMDB.length} resultados encontrados`;
        if (resultadosTMDB.length === 0) {
            resultadosLista.innerHTML = '<p class="nfx-busq-info">No encontramos películas con ese nombre.</p>';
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

            const syn = document.createElement('p');
            syn.textContent = item.overview || 'Sin sinopsis disponible.';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'nfx-btn-rojo';
            if (yaEnCola(item.tmdb_id)) {
                btn.textContent = 'Ya está en la cola ✓';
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
                      : 'Usá el buscador de arriba para agregar películas para ver juntos.'
              }</p>
            `;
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
                        ? 'La migración SQL ya está lista en supabase/migrations/. Apenas corras supabase db push aparece la cola acá.'
                        : error.message
                }</p>
                <button type="button" class="nfx-btn-rojo nfx-reintentar">Reintentar</button>
              </div>`;
            colaEl.querySelector('.nfx-reintentar')?.addEventListener('click', cargar);
            return;
        }
        pelis = data;
        pintarCola();
        pintarResultados();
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
        pestania = 'pendientes';
        actualizarTabs();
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
        pintarResultados();

        const { error } = await borrarPeli(peli.id);
        if (error) {
            pelis = previas;
            pintarCola();
            pintarResultados();
        }
    }

    function actualizarTabs() {
        tabs.forEach((t) => {
            const activo = t.dataset.tab === pestania;
            t.classList.toggle('activo', activo);
            t.setAttribute('aria-selected', String(activo));
        });
    }

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            pestania = tab.dataset.tab;
            actualizarTabs();
            pintarCola();
        });
    });

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (!q) return;

        buscando = true;
        errorBusqueda = '';
        resultadosTMDB = [];
        pintarResultados();

        const { data, error } = await buscarPelisTMDB(q);
        buscando = false;

        if (error) {
            errorBusqueda =
                'El buscador TMDB necesita el proxy /api/pelis con TMDB_TOKEN en Netlify (en local se prueba con netlify dev).';
        } else {
            resultadosTMDB = data ?? [];
        }
        pintarResultados();
    });

    cerrarBusquedaBtn.addEventListener('click', () => {
        resultadosTMDB = [];
        errorBusqueda = '';
        buscando = false;
        searchInput.value = '';
        pintarResultados();
    });

    const cancelarSesion = alCambiarSesion(() => {
        pintarCola();
        pintarResultados();
    });

    await cargar();
    const canal = suscribirPelis(cargar);

    return () => {
        cancelarSesion();
        if (canal) supabase.removeChannel(canal);
    };
}
