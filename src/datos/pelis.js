// Capa de datos para Pelis (tabla `movies` + catálogo paginado con filtros vía /api/pelis a TMDB). Sin DOM.

import { supabase } from '../lib/supabase.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p/';

export const COLECCIONES_TMDB = [
    { id: 'trending', nombre: '★ Tendencias' },
    { id: 'now_playing', nombre: 'En cartelera' },
    { id: 'popular', nombre: 'Populares' },
    { id: 'top_rated', nombre: 'Clásicos top' }
];

export const GENEROS_TMDB = [
    { id: '10749', nombre: 'Romance' },
    { id: '35', nombre: 'Comedia' },
    { id: '14', nombre: 'Fantasía' },
    { id: '878', nombre: 'Sci-Fi' },
    { id: '16', nombre: 'Animación' },
    { id: '18', nombre: 'Drama' },
    { id: '27', nombre: 'Terror' },
    { id: '53', nombre: 'Thriller' },
    { id: '28', nombre: 'Acción' },
    { id: '12', nombre: 'Aventura' },
    { id: '9648', nombre: 'Misterio' },
    { id: '10751', nombre: 'Familiar' }
];

export const ORDENES_TMDB = [
    { id: 'popularity.desc', nombre: 'Más populares' },
    { id: 'vote_average.desc', nombre: 'Mejor calificadas' },
    { id: 'primary_release_date.desc', nombre: 'Más recientes' },
    { id: 'vote_count.desc', nombre: 'Más votadas' }
];

export const DECADAS_TMDB = [
    { id: '', nombre: 'Todas las épocas', from: '', to: '' },
    { id: '2020s', nombre: '2020s', from: '2020', to: '2029' },
    { id: '2010s', nombre: '2010s', from: '2010', to: '2019' },
    { id: '2000s', nombre: '2000s', from: '2000', to: '2009' },
    { id: '1990s', nombre: 'Años 90', from: '1990', to: '1999' },
    { id: 'clasicas', nombre: '80s o antes', from: '', to: '1989' }
];

export const NOTAS_TMDB = [
    { id: '', nombre: 'Cualquier nota' },
    { id: '6.5', nombre: '6.5+ ★' },
    { id: '7', nombre: '7.0+ ★' },
    { id: '7.5', nombre: '7.5+ ★' },
    { id: '8', nombre: '8.0+ ★' }
];

export const IDIOMAS_TMDB = [
    { id: '', nombre: 'Todos los idiomas' },
    { id: 'es', nombre: 'Español' },
    { id: 'en', nombre: 'Inglés' },
    { id: 'ja', nombre: 'Japonés / Anime' },
    { id: 'ko', nombre: 'Coreano' },
    { id: 'fr', nombre: 'Francés' },
    { id: 'it', nombre: 'Italiano' }
];

const NOMBRES_GENERO = new Map(GENEROS_TMDB.map((g) => [Number(g.id), g.nombre]));

export function nombresDeGeneros(genreIds) {
    if (!Array.isArray(genreIds)) return [];
    return genreIds
        .map((id) => NOMBRES_GENERO.get(Number(id)))
        .filter(Boolean)
        .slice(0, 3);
}

export function urlPosterTMDB(posterPath, tamano = 'w342') {
    if (!posterPath || typeof posterPath !== 'string') return null;
    return `${TMDB_IMG_BASE}${tamano}${posterPath}`;
}

export function mapearResultadoTMDB(raw) {
    if (!raw || !raw.id) return null;
    const title = (raw.title || raw.original_title || '').trim();
    if (!title) return null;

    const yearMatch = /^(\d{4})/.exec(raw.release_date ?? '');
    const rating =
        typeof raw.vote_average === 'number' && raw.vote_average > 0
            ? Math.round(raw.vote_average * 10) / 10
            : null;

    return {
        tmdb_id: Number(raw.id),
        title,
        year: yearMatch ? Number(yearMatch[1]) : null,
        poster_path: raw.poster_path ?? null,
        overview: (raw.overview ?? '').trim(),
        rating,
        genre_ids: Array.isArray(raw.genre_ids) ? raw.genre_ids.map(Number) : []
    };
}

export function mapearResultadosTMDB(payload) {
    const lista = Array.isArray(payload?.results) ? payload.results : [];
    return lista.map(mapearResultadoTMDB).filter(Boolean);
}

export function deduplicarPelis(actuales = [], nuevas = []) {
    const vistos = new Set(actuales.map((p) => p.tmdb_id));
    const resultado = [...actuales];
    for (const peli of nuevas) {
        if (!peli || vistos.has(peli.tmdb_id)) continue;
        vistos.add(peli.tmdb_id);
        resultado.push(peli);
    }
    return resultado;
}

function hashSemilla(texto) {
    let h = 2166136261;
    for (let i = 0; i < texto.length; i++) {
        h ^= texto.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

export function claveDiaLocal(fecha = new Date()) {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, '0');
    const d = String(fecha.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

/**
 * Mezcla una lista de películas de forma determinística según el día actual
 * (cambia todos los días, pero se mantiene estable durante el mismo día).
 */
export function mezclarDelDia(items = [], claveExtra = '', fecha = new Date()) {
    const copia = [...items];
    if (copia.length <= 1) return copia;

    let estado = hashSemilla(`${claveDiaLocal(fecha)}::${claveExtra}`) || 1;
    const rand = () => {
        estado = (estado + 0x6d2b79f5) | 0;
        let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

/**
 * Página inicial rotativa (1..maxPaginas) que cambia cada día para que
 * el catálogo muestre películas distintas de primeras cada jornada.
 */
export function paginaBaseDelDia(claveExtra = '', maxPaginas = 3, fecha = new Date()) {
    const h = hashSemilla(`page::${claveDiaLocal(fecha)}::${claveExtra}`);
    return (h % Math.max(1, maxPaginas)) + 1;
}

function empaquetarPagina(json, fallbackPage = 1) {
    const data = mapearResultadosTMDB(json);
    const page = Number(json?.page) || fallbackPage;
    const totalPages = Number(json?.total_pages) || (data.length > 0 ? page : 0);
    const totalResults = Number(json?.total_results) || data.length;
    return { data, page, totalPages, totalResults, error: null };
}

export async function buscarPelisTMDB(query, { page = 1, fetchImpl = fetch } = {}) {
    const limpio = (query ?? '').trim();
    if (!limpio) return { data: [], page: 1, totalPages: 0, totalResults: 0, error: null };

    const params = new URLSearchParams({ query: limpio });
    if (page > 1) params.set('page', String(page));

    try {
        const resp = await fetchImpl(`/api/pelis?${params.toString()}`);
        if (!resp.ok) {
            return {
                data: null,
                page,
                totalPages: 0,
                totalResults: 0,
                error: new Error(`No se pudo buscar películas (${resp.status})`)
            };
        }
        const json = await resp.json();
        return empaquetarPagina(json, page);
    } catch (error) {
        return { data: null, page, totalPages: 0, totalResults: 0, error };
    }
}

export async function explorarPelisTMDB(
    {
        mode = null,
        movieId = null,
        genres = [],
        sort = '',
        yearFrom = '',
        yearTo = '',
        minRating = '',
        lang = '',
        page = 1
    } = {},
    { fetchImpl = fetch } = {}
) {
    const params = new URLSearchParams();
    const listaGeneros = Array.isArray(genres) ? genres.filter(Boolean) : [];
    const hayFiltros = Boolean(
        listaGeneros.length > 0 || sort || yearFrom || yearTo || minRating || lang
    );

    if (mode === 'similar' && movieId) {
        params.set('mode', 'similar');
        params.set('movie_id', String(movieId));
    } else if (hayFiltros) {
        params.set('mode', 'discover');
        if (listaGeneros.length > 0) params.set('genres', listaGeneros.join(','));
        if (sort) params.set('sort', sort);
        if (yearFrom) params.set('year_from', String(yearFrom));
        if (yearTo) params.set('year_to', String(yearTo));
        if (minRating) params.set('min_rating', String(minRating));
        if (lang) params.set('lang', lang);
    } else {
        params.set('mode', mode || 'trending');
    }

    if (page > 1) params.set('page', String(page));

    try {
        const resp = await fetchImpl(`/api/pelis?${params.toString()}`);
        if (!resp.ok) {
            return {
                data: null,
                page,
                totalPages: 0,
                totalResults: 0,
                error: new Error(`No se pudo cargar el catálogo (${resp.status})`)
            };
        }
        const json = await resp.json();
        return empaquetarPagina(json, page);
    } catch (error) {
        return { data: null, page, totalPages: 0, totalResults: 0, error };
    }
}

export async function cargarPelis() {
    const { data, error } = await conReintentos(() =>
        supabase
            .from('movies')
            .select('*')
            .order('watched', { ascending: true })
            .order('created_at', { ascending: false })
    );

    if (error) return { data: null, error };
    avisarSiHayNovedad('pelis', masReciente(data));
    return { data, error: null };
}

export async function agregarPeli(peli) {
    const { data, error } = await supabase
        .from('movies')
        .insert({
            tmdb_id: peli.tmdb_id,
            title: peli.title,
            year: peli.year ?? null,
            poster_path: peli.poster_path ?? null,
            overview: peli.overview ?? '',
            watched: false
        })
        .select()
        .single();
    return { data, error };
}

export async function marcarPeliVista(id, watched) {
    const { error } = await supabase
        .from('movies')
        .update({ watched: Boolean(watched) })
        .eq('id', id);
    return { error };
}

export async function borrarPeli(id) {
    const { error } = await supabase.from('movies').delete().eq('id', id);
    return { error };
}

export function suscribirPelis(alCambiar) {
    return suscribirEnVivo('movies', alCambiar);
}
