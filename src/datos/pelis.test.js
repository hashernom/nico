import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase.js', () => ({
    supabase: { from: vi.fn(), channel: vi.fn() }
}));

import {
    buscarPelisTMDB,
    explorarPelisTMDB,
    mapearResultadoTMDB,
    mapearResultadosTMDB,
    urlPosterTMDB
} from './pelis.js';

describe('pelis (TMDB)', () => {
    it('arma URLs de póster con tamaño configurable y devuelve null si no hay path', () => {
        expect(urlPosterTMDB('/abc123.jpg')).toBe('https://image.tmdb.org/t/p/w342/abc123.jpg');
        expect(urlPosterTMDB('/abc123.jpg', 'w500')).toBe(
            'https://image.tmdb.org/t/p/w500/abc123.jpg'
        );
        expect(urlPosterTMDB(null)).toBeNull();
        expect(urlPosterTMDB('')).toBeNull();
    });

    it('mapea un resultado crudo de TMDB al formato de la tabla movies', () => {
        expect(
            mapearResultadoTMDB({
                id: 671,
                title: 'Harry Potter y la piedra filosofal',
                release_date: '2001-11-16',
                poster_path: '/hp1.jpg',
                overview: 'Un niño descubre que es mago.',
                vote_average: 7.91
            })
        ).toEqual({
            tmdb_id: 671,
            title: 'Harry Potter y la piedra filosofal',
            year: 2001,
            poster_path: '/hp1.jpg',
            overview: 'Un niño descubre que es mago.',
            rating: 7.9
        });
    });

    it('filtra entradas inválidas y tolera fechas faltantes', () => {
        const res = mapearResultadosTMDB({
            results: [
                { id: 1, original_title: 'Sin fecha', release_date: '', poster_path: null },
                { id: null, title: 'Sin id' },
                { id: 2 }
            ]
        });
        expect(res).toEqual([
            {
                tmdb_id: 1,
                title: 'Sin fecha',
                year: null,
                poster_path: null,
                overview: '',
                rating: null
            }
        ]);
    });

    it('buscarPelisTMDB llama al proxy /api/pelis y mapea la respuesta', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                results: [
                    {
                        id: 42,
                        title: 'Shrek',
                        release_date: '2001-05-18',
                        poster_path: '/shrek.jpg',
                        overview: 'Un ogro.'
                    }
                ]
            })
        });

        const { data, error } = await buscarPelisTMDB('Shrek', { fetchImpl: fetchMock });
        expect(error).toBeNull();
        expect(fetchMock).toHaveBeenCalledWith('/api/pelis?query=Shrek');
        expect(data).toHaveLength(1);
        expect(data[0].title).toBe('Shrek');
    });

    it('buscarPelisTMDB devuelve vacío si la query está en blanco', async () => {
        const fetchMock = vi.fn();
        const { data, error } = await buscarPelisTMDB('   ', { fetchImpl: fetchMock });
        expect(error).toBeNull();
        expect(data).toEqual([]);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('explorarPelisTMDB consulta por colección y por género', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                results: [{ id: 7, title: 'About Time', release_date: '2013-09-04', vote_average: 7.9 }]
            })
        });

        const resCol = await explorarPelisTMDB({ mode: 'trending' }, { fetchImpl: fetchMock });
        expect(fetchMock).toHaveBeenCalledWith('/api/pelis?mode=trending');
        expect(resCol.data[0].rating).toBe(7.9);

        await explorarPelisTMDB({ genre: '10749' }, { fetchImpl: fetchMock });
        expect(fetchMock).toHaveBeenCalledWith('/api/pelis?genre=10749');
    });
});
