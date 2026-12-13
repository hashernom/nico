// App 12: Pelis — Netflix retro (época sobre rojo / DVD Queue 2007).
// Plataforma completa con búsqueda, colecciones, recomendaciones personalizadas,
// géneros combinables, filtros finos (orden, época, nota, idioma), rotación diaria
// y paginación real contra TMDB vía /api/pelis + cola compartida en Supabase (`movies`).

import {
    COLECCIONES_TMDB,
    DECADAS_TMDB,
    GENEROS_TMDB,
    IDIOMAS_TMDB,
    NOTAS_TMDB,
    ORDENES_TMDB,
    agregarPeli,
    borrarPeli,
    buscarPelisTMDB,
    cargarPelis,
    deduplicarPelis,
    explorarPelisTMDB,
    marcarPeliVista,
    mezclarDelDia,
    nombresDeGeneros,
    paginaBaseDelDia,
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
    let cargandoMas = false;
    let errorBusqueda = '';
    let tituloCatalogo = '★ Tendencias de hoy';
    let catalogoCargado = false;
    let avisoAgregada = '';
    let timerAviso = null;

    // Estado del explorador / filtros
    let modoOrigen = 'coleccion'; // 'coleccion' | 'discover' | 'busqueda' | 'similar'
    let coleccionActiva = 'trending';
    let generosActivos = new Set();
    let ordenActivo = 'popularity.desc';
    let decadaActiva = '';
    let notaMinActiva = '';
    let idiomaActivo = '';
    let ocultarEnCola = false;
    let queryActiva = '';
    let similarBase = null; // { tmdb_id, title }
    let saltoManual = 0; // incrementa al tocar "Otra tanda"

    // Estado de paginación TMDB
    let paginaInicial = 1;
    let paginaActual = 1;
    let totalPaginas = 0;
    let totalResultados = 0;
    let paginasCargadas = new Set();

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
            <input type="search" name="query" placeholder="Buscar título en TMDB..." autocomplete="off">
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
            <button type="button" class="nfx-chip nfx-chip--especial" data-para-ustedes hidden>✨ Para ustedes</button>
            <button type="button" class="nfx-chip nfx-chip--accion" data-otra-tanda title="Mostrar otra selección">🎲 Otra tanda</button>
          </div>

          <div class="nfx-chips-fila nfx-chips-generos" aria-label="Filtrar por uno o más géneros">
            ${GENEROS_TMDB.map(
                (g) =>
                    `<button type="button" class="nfx-chip nfx-chip--genero" data-genero="${g.id}" aria-pressed="false">${g.nombre}</button>`
            ).join('')}
          </div>

          <div class="nfx-controles-finos" aria-label="Filtros avanzados">
            <select class="nfx-select" data-filtro="orden" aria-label="Ordenar por">
              ${ORDENES_TMDB.map((o) => `<option value="${o.id}">${o.nombre}</option>`).join('')}
            </select>
            <select class="nfx-select" data-filtro="decada" aria-label="Década">
              ${DECADAS_TMDB.map((d) => `<option value="${d.id}">${d.nombre}</option>`).join('')}
            </select>
            <select class="nfx-select" data-filtro="nota" aria-label="Nota mínima">
              ${NOTAS_TMDB.map((n) => `<option value="${n.id}">${n.nombre}</option>`).join('')}
            </select>
            <select class="nfx-select" data-filtro="idioma" aria-label="Idioma original">
              ${IDIOMAS_TMDB.map((l) => `<option value="${l.id}">${l.nombre}</option>`).join('')}
            </select>
          </div>

          <div class="nfx-filtros-pie">
            <label class="nfx-check-ocultar">
              <input type="checkbox" data-ocultar-cola>
              <span>Ocultar las que ya están en nuestra lista</span>
            </label>
            <button type="button" class="nfx-limpiar-filtros oculto">Limpiar filtros</button>
          </div>
        </div>

        <div class="nfx-resultados-head">
          <div class="nfx-resultados-meta">
            <strong class="nfx-resultados-titulo">★ Tendencias de hoy</strong>
            <span class="nfx-resultados-conteo"></span>
          </div>
          <button type="button" class="nfx-cerrar-busqueda">Ver mi cola →</button>
        </div>

        <div class="nfx-resultados-lista"></div>

        <div class="nfx-paginacion oculto">
          <button type="button" class="nfx-btn-mas">Cargar más películas (+20)</button>
        </div>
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
    const resultadosConteo = raiz.querySelector('.nfx-resultados-conteo');
    const resultadosLista = raiz.querySelector('.nfx-resultados-lista');
    const cerrarBusquedaBtn = raiz.querySelector('.nfx-cerrar-busqueda');
    const paginacionWrap = raiz.querySelector('.nfx-paginacion');
    const cargarMasBtn = raiz.querySelector('.nfx-btn-mas');
    const colaEl = raiz.querySelector('.nfx-cola');
    const tabs = [...raiz.querySelectorAll('.nfx-tab')];
    const chipsColeccion = [...raiz.querySelectorAll('[data-coleccion]')];
    const chipsGenero = [...raiz.querySelectorAll('[data-genero]')];
    const paraUstedesBtn = raiz.querySelector('[data-para-ustedes]');
    const otraTandaBtn = raiz.querySelector('[data-otra-tanda]');
    const selectOrden = raiz.querySelector('[data-filtro="orden"]');
    const selectDecada = raiz.querySelector('[data-filtro="decada"]');
    const selectNota = raiz.querySelector('[data-filtro="nota"]');
    const selectIdioma = raiz.querySelector('[data-filtro="idioma"]');
    const checkOcultar = raiz.querySelector('[data-ocultar-cola]');
    const limpiarFiltrosBtn = raiz.querySelector('.nfx-limpiar-filtros');
    const countPendientes = raiz.querySelector('[data-count="pendientes"]');
    const countVistas = raiz.querySelector('[data-count="vistas"]');
    const avisoEl = raiz.querySelector('.nfx-aviso');
    const avisoTextoEl = raiz.querySelector('.nfx-aviso-texto');
    const avisoIrBtn = raiz.querySelector('.nfx-aviso-ir');

    contenedor.appendChild(raiz);

    function yaEnCola(tmdbId) {
        return pelis.some((p) => p.tmdb_id === tmdbId);
    }

    function hayFiltrosFinos() {
        return Boolean(
            generosActivos.size > 0 ||
                ordenActivo !== 'popularity.desc' ||
                decadaActiva ||
                notaMinActiva ||
                idiomaActivo
        );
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

    function actualizarControlesUI() {
        const hayFinos = hayFiltrosFinos();
        chipsColeccion.forEach((b) => {
            const activo = modoOrigen === 'coleccion' && coleccionActiva === b.dataset.coleccion;
            b.classList.toggle('activo', activo);
        });
        chipsGenero.forEach((b) => {
            const activo = generosActivos.has(b.dataset.genero);
            b.classList.toggle('activo', activo);
            b.setAttribute('aria-pressed', String(activo));
        });
        paraUstedesBtn.hidden = pelis.length === 0;
        paraUstedesBtn.classList.toggle('activo', modoOrigen === 'similar');
        limpiarFiltrosBtn.classList.toggle(
            'oculto',
            !hayFinos && modoOrigen !== 'busqueda' && modoOrigen !== 'similar' && !ocultarEnCola
        );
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

    function construirTituloDiscover() {
        const partes = [];
        if (generosActivos.size > 0) {
            const nombres = [...generosActivos]
                .map((id) => GENEROS_TMDB.find((g) => g.id === id)?.nombre)
                .filter(Boolean);
            partes.push(nombres.join(' + '));
        } else {
            partes.push('Catálogo completo');
        }
        const dec = DECADAS_TMDB.find((d) => d.id === decadaActiva);
        if (dec && dec.id) partes.push(dec.nombre);
        if (notaMinActiva) partes.push(`${notaMinActiva}+ ★`);
        const lang = IDIOMAS_TMDB.find((l) => l.id === idiomaActivo);
        if (lang && lang.id) partes.push(lang.nombre);
        return partes.join(' · ');
    }

    function debeMezclarDiariamente() {
        if (modoOrigen === 'busqueda') return false;
        if (modoOrigen === 'discover' && ordenActivo !== 'popularity.desc') return false;
        return true;
    }

    function claveSemillaActual() {
        return `${modoOrigen}:${coleccionActiva}:${[...generosActivos].sort().join(',')}:${decadaActiva}:${notaMinActiva}:${idiomaActivo}:${similarBase?.tmdb_id ?? ''}:s${saltoManual}`;
    }

    async function pedirPagina(page, { acumular = false } = {}) {
        if (acumular) {
            cargandoMas = true;
            cargarMasBtn.disabled = true;
            cargarMasBtn.textContent = 'Cargando más películas...';
        } else {
            buscando = true;
            errorBusqueda = '';
            resultadosTMDB = [];
            paginasCargadas = new Set();
            pintarResultados();
        }

        let res;
        if (modoOrigen === 'busqueda') {
            res = await buscarPelisTMDB(queryActiva, { page });
        } else if (modoOrigen === 'similar' && similarBase) {
            res = await explorarPelisTMDB({ mode: 'similar', movieId: similarBase.tmdb_id, page });
        } else if (modoOrigen === 'discover' || hayFiltrosFinos()) {
            const dec = DECADAS_TMDB.find((d) => d.id === decadaActiva);
            res = await explorarPelisTMDB({
                genres: [...generosActivos],
                sort: ordenActivo,
                yearFrom: dec?.from ?? '',
                yearTo: dec?.to ?? '',
                minRating: notaMinActiva,
                lang: idiomaActivo,
                page
            });
        } else {
            res = await explorarPelisTMDB({ mode: coleccionActiva, page });
        }

        buscando = false;
        cargandoMas = false;

        if (res.error) {
            errorBusqueda =
                'No se pudo cargar el catálogo TMDB. Verificá tu conexión o el proxy /api/pelis.';
            pintarResultados();
            return;
        }

        paginasCargadas.add(page);
        paginaActual = page;
        totalPaginas = res.totalPages;
        totalResultados = res.totalResults;

        let lote = res.data ?? [];
        if (debeMezclarDiariamente()) {
            lote = mezclarDelDia(lote, `${claveSemillaActual()}:p${page}`);
        }

        resultadosTMDB = acumular ? deduplicarPelis(resultadosTMDB, lote) : lote;
        pintarResultados();
    }

    function siguientePaginaDisponible() {
        if (totalPaginas <= 1) return null;
        // Si arrancamos en página rotativa (ej. 2 o 3), primero recorremos hacia arriba y luego la 1
        for (let p = paginaActual + 1; p <= totalPaginas; p++) {
            if (!paginasCargadas.has(p)) return p;
        }
        for (let p = 1; p < paginaInicial; p++) {
            if (!paginasCargadas.has(p)) return p;
        }
        return null;
    }

    function ejecutarConsultaActual() {
        catalogoCargado = true;
        if (modoOrigen === 'busqueda') {
            tituloCatalogo = `Búsqueda · "${queryActiva}"`;
            paginaInicial = 1;
        } else if (modoOrigen === 'similar' && similarBase) {
            tituloCatalogo = `Parecidas a "${similarBase.title}"`;
            paginaInicial = 1;
        } else if (modoOrigen === 'discover' || hayFiltrosFinos()) {
            modoOrigen = 'discover';
            tituloCatalogo = construirTituloDiscover();
            // Rotación diaria de página inicial cuando es orden popular y sin filtros ultra-restrictivos
            const maxRot = ordenActivo === 'popularity.desc' && !idiomaActivo && !notaMinActiva ? 3 : 1;
            paginaInicial = maxRot > 1 ? paginaBaseDelDia(claveSemillaActual(), maxRot) : 1;
        } else {
            const col = COLECCIONES_TMDB.find((c) => c.id === coleccionActiva);
            tituloCatalogo = `${col?.nombre ?? 'Catálogo'} · Selección del día`;
            paginaInicial = paginaBaseDelDia(claveSemillaActual(), 3);
        }

        pedirPagina(paginaInicial, { acumular: false });
    }

    function pintarResultados() {
        actualizarControlesUI();
        resultadosLista.replaceChildren();
        paginacionWrap.classList.add('oculto');

        if (buscando) {
            resultadosTitulo.textContent = 'Consultando catálogo TMDB...';
            resultadosConteo.textContent = '';
            resultadosLista.innerHTML = '<p class="nfx-busq-info">Buscando películas...</p>';
            return;
        }

        if (errorBusqueda) {
            resultadosTitulo.textContent = 'No se pudo cargar el catálogo';
            resultadosConteo.textContent = '';
            const p = document.createElement('p');
            p.className = 'nfx-busq-error';
            p.textContent = errorBusqueda;
            resultadosLista.appendChild(p);
            return;
        }

        const visibles = ocultarEnCola
            ? resultadosTMDB.filter((item) => !yaEnCola(item.tmdb_id))
            : resultadosTMDB;

        resultadosTitulo.textContent = tituloCatalogo;
        resultadosConteo.textContent =
            totalResultados > 0
                ? `Mostrando ${visibles.length} de ${totalResultados.toLocaleString('es-AR')} películas`
                : '';

        if (visibles.length === 0) {
            resultadosLista.innerHTML = `<p class="nfx-busq-info">${
                ocultarEnCola && resultadosTMDB.length > 0
                    ? 'Ya agregaron todas las de esta tanda. Tocá "Cargar más" o "Otra tanda".'
                    : 'No encontramos películas con esa combinación de filtros. Probá aflojar la nota o década.'
            }</p>`;
        } else {
            const puedeAgregar = haySesion();

            for (const item of visibles) {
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

                const tagsGen = nombresDeGeneros(item.genre_ids);
                const genRow = document.createElement('div');
                genRow.className = 'nfx-res-generos';
                for (const nom of tagsGen) {
                    const tag = document.createElement('span');
                    tag.className = 'nfx-gen-tag';
                    tag.textContent = nom;
                    genRow.appendChild(tag);
                }

                const syn = document.createElement('p');
                syn.textContent = item.overview || 'Sin sinopsis disponible.';

                const acciones = document.createElement('div');
                acciones.className = 'nfx-res-acciones';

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

                const simBtn = document.createElement('button');
                simBtn.type = 'button';
                simBtn.className = 'nfx-btn-similar';
                simBtn.textContent = 'Similares';
                simBtn.title = `Ver películas parecidas a ${item.title}`;
                simBtn.addEventListener('click', () => abrirSimilares(item));

                acciones.append(btn, simBtn);
                info.append(tit, ...(tagsGen.length > 0 ? [genRow] : []), syn, acciones);
                card.append(poster, info);
                resultadosLista.appendChild(card);
            }
        }

        const sig = siguientePaginaDisponible();
        if (sig !== null) {
            paginacionWrap.classList.remove('oculto');
            cargarMasBtn.disabled = cargandoMas;
            cargarMasBtn.textContent = cargandoMas
                ? 'Cargando más películas...'
                : 'Cargar más películas (+20)';
        }
    }

    function pintarCola() {
        const pendientes = pelis.filter((p) => !p.watched);
        const vistas = pelis.filter((p) => p.watched);

        countPendientes.textContent = String(pendientes.length);
        countVistas.textContent = String(vistas.length);
        paraUstedesBtn.hidden = pelis.length === 0;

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
                      : 'Buscá arriba o entrá a "Explorar catálogo" para descubrir películas por género, década o nota.'
              }</p>
              ${
                  pestania === 'pendientes'
                      ? '<button type="button" class="nfx-btn-rojo nfx-ir-explorar">Explorar catálogo ★</button>'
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

            const acciones = document.createElement('div');
            acciones.className = 'nfx-dvd-acciones';

            if (haySesion()) {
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
            }

            if (peli.tmdb_id) {
                const simBtn = document.createElement('button');
                simBtn.type = 'button';
                simBtn.className = 'nfx-btn-similar';
                simBtn.textContent = 'Similares';
                simBtn.addEventListener('click', () => abrirSimilares(peli));
                acciones.appendChild(simBtn);
            }

            if (acciones.childElementCount > 0) {
                cuerpo.appendChild(acciones);
            }

            card.append(num, sobre, cuerpo);
            grid.appendChild(card);
        });

        colaEl.appendChild(grid);
    }

    function abrirSimilares(peli) {
        pestania = 'explorar';
        modoOrigen = 'similar';
        similarBase = { tmdb_id: peli.tmdb_id, title: peli.title };
        generosActivos.clear();
        searchInput.value = '';
        actualizarTabs();
        ejecutarConsultaActual();
    }

    function irAExplorar() {
        pestania = 'explorar';
        actualizarTabs();
        if (!catalogoCargado) {
            modoOrigen = 'coleccion';
            coleccionActiva = 'trending';
            ejecutarConsultaActual();
        } else {
            pintarResultados();
        }
    }

    function resetearFiltros() {
        generosActivos.clear();
        ordenActivo = 'popularity.desc';
        decadaActiva = '';
        notaMinActiva = '';
        idiomaActivo = '';
        ocultarEnCola = false;
        queryActiva = '';
        similarBase = null;
        searchInput.value = '';
        selectOrden.value = ordenActivo;
        selectDecada.value = '';
        selectNota.value = '';
        selectIdioma.value = '';
        checkOcultar.checked = false;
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

    // ── Eventos de navegación y filtros ──────────────────────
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
            resetearFiltros();
            modoOrigen = 'coleccion';
            coleccionActiva = btn.dataset.coleccion;
            ejecutarConsultaActual();
        });
    });

    paraUstedesBtn.addEventListener('click', () => {
        const conTmdb = pelis.filter((p) => p.tmdb_id);
        if (conTmdb.length === 0) return;
        const elegida = conTmdb[saltoManual % conTmdb.length];
        saltoManual += 1;
        abrirSimilares(elegida);
    });

    otraTandaBtn.addEventListener('click', () => {
        saltoManual += 1;
        if (modoOrigen === 'similar' && pelis.length > 0) {
            const conTmdb = pelis.filter((p) => p.tmdb_id);
            if (conTmdb.length > 0) {
                similarBase = conTmdb[saltoManual % conTmdb.length];
            }
        }
        ejecutarConsultaActual();
    });

    chipsGenero.forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.genero;
            if (generosActivos.has(id)) {
                generosActivos.delete(id);
            } else {
                generosActivos.add(id);
            }
            searchInput.value = '';
            queryActiva = '';
            similarBase = null;
            modoOrigen = hayFiltrosFinos() ? 'discover' : 'coleccion';
            ejecutarConsultaActual();
        });
    });

    function alCambiarSelectFiltro() {
        ordenActivo = selectOrden.value;
        decadaActiva = selectDecada.value;
        notaMinActiva = selectNota.value;
        idiomaActivo = selectIdioma.value;
        searchInput.value = '';
        queryActiva = '';
        similarBase = null;
        modoOrigen = hayFiltrosFinos() ? 'discover' : 'coleccion';
        ejecutarConsultaActual();
    }

    selectOrden.addEventListener('change', alCambiarSelectFiltro);
    selectDecada.addEventListener('change', alCambiarSelectFiltro);
    selectNota.addEventListener('change', alCambiarSelectFiltro);
    selectIdioma.addEventListener('change', alCambiarSelectFiltro);

    checkOcultar.addEventListener('change', () => {
        ocultarEnCola = checkOcultar.checked;
        pintarResultados();
    });

    limpiarFiltrosBtn.addEventListener('click', () => {
        resetearFiltros();
        modoOrigen = 'coleccion';
        coleccionActiva = 'trending';
        ejecutarConsultaActual();
    });

    cargarMasBtn.addEventListener('click', () => {
        const sig = siguientePaginaDisponible();
        if (sig !== null && !cargandoMas) {
            pedirPagina(sig, { acumular: true });
        }
    });

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (!q) {
            irAExplorar();
            return;
        }
        pestania = 'explorar';
        modoOrigen = 'busqueda';
        queryActiva = q;
        actualizarTabs();
        ejecutarConsultaActual();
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
