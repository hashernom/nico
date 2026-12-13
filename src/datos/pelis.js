// Capa de datos para Pelis (tabla `movies` + búsqueda/descubrimiento vía proxy /api/pelis a TMDB). Sin DOM.

import { supabase } from '../lib/supabase.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p/';

export const COLECCIONES_TMDB = [
    { id: 'trending', nombre: '★ Recomendadas' },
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
    { id: '12', nombre: 'Aventura' }
];

export function urlPosterTMDB(posterPath, tamano = 'w342') {
    if (!posterPath || typeof posterPath !== 'string') return null;
    return `${TMDB_IMG_BASE}${tamano}${posterPath}`;
}

export function mapearResultadoTMDB(raw) {
    if (!raw || !raw.id) return null;
    const title = (raw.title || raw.original_title || '').trim();
    if (!title) return null;

    const yearMatch = /^(\d{4})/.exec(raw.release_date ?? '');
    const rating = typeof raw.vote_average === 'number' && raw.vote_average > 0
        ? Math.round(raw.vote_average * 10) / 10
        : null;

    return {
        tmdb_id: Number(raw.id),
        title,
        year: yearMatch ? Number(yearMatch[1]) : null,
        poster_path: raw.poster_path ?? null,
        overview: (raw.overview ?? '').trim(),
        rating
    };
}

export function mapearResultadosTMDB(payload) {
    const lista = Array.isArray(payload?.results) ? payload.results : [];
    return lista.map(mapearResultadoTMDB).filter(Boolean);
}

export async function buscarPelisTMDB(query, { fetchImpl = fetch } = {}) {
    const limpio = (query ?? '').trim();
    if (!limpio) return { data: [], error: null };

    try {
        const resp = await fetchImpl(`/api/pelis?query=${encodeURIComponent(limpio)}`);
        if (!resp.ok) {
            return { data: null, error: new Error(`No se pudo buscar películas (${resp.status})`) };
        }
        const json = await resp.json();
        return { data: mapearResultadosTMDB(json), error: null };
    } catch (error) {
        return { data: null, error };
    }
}

export async function explorarPelisTMDB({ mode = null, genre = null } = {}, { fetchImpl = fetch } = {}) {
    const params = new URLSearchParams();
    if (genre) params.set('genre', String(genre));
    else params.set('mode', mode || 'trending');

    try {
        const resp = await fetchImpl(`/api/pelis?${params.toString()}`);
        if (!resp.ok) {
            return { data: null, error: new Error(`No se pudo cargar el catálogo (${resp.status})`) };
        }
        const json = await resp.json();
        return { data: mapearResultadosTMDB(json), error: null };
    } catch (error) {
        return { data: null, error };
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
