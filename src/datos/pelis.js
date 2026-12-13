// Capa de datos para Pelis (tabla `movies` + búsqueda vía proxy /api/pelis a TMDB). Sin DOM.

import { supabase } from '../lib/supabase.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p/';

export function urlPosterTMDB(posterPath, tamano = 'w342') {
    if (!posterPath || typeof posterPath !== 'string') return null;
    return `${TMDB_IMG_BASE}${tamano}${posterPath}`;
}

export function mapearResultadoTMDB(raw) {
    if (!raw || !raw.id) return null;
    const title = (raw.title || raw.original_title || '').trim();
    if (!title) return null;

    const yearMatch = /^(\d{4})/.exec(raw.release_date ?? '');
    return {
        tmdb_id: Number(raw.id),
        title,
        year: yearMatch ? Number(yearMatch[1]) : null,
        poster_path: raw.poster_path ?? null,
        overview: (raw.overview ?? '').trim()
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
