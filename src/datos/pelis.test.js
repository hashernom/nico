import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase.js', () => ({
    supabase: { from: vi.fn(), channel: vi.fn() }
}));

import {
    buscarPelisTMDB,
    deduplicarPelis,
    explorarPelisTMDB,
    mapearResultadoTMDB,
    mapearResultadosTMDB,
    mezclarDelDia,
    nombresDeGeneros,
    paginaBaseDelDia,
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

    it('mapea un resultado crudo de TMDB con rating y géneros', () => {
        expect(
            mapearResultadoTMDB({
                id: 671,
                title: 'Harry Potter y la piedra filosofal',
                release_date: '2001-11-16',
                poster_path: '/hp1.jpg',
                overview: 'Un niño descubre que es mago.',
                vote_average: 7.91,
                genre_ids: [14, 12]
            })
        ).toEqual({
            tmdb_id: 671,
            title: 'Harry Potter y la piedra filosofal',
            year: 2001,
            poster_path: '/hp1.jpg',
            overview: 'Un niño descubre que es mago.',
            rating: 7.9,
            genre_ids: [14, 12]
        });

        expect(nombresDeGeneros([14, 12])).toEqual(['Fantasía', 'Aventura']);
    });

    it('filtra entradas inválidas y deduplica al paginar', () => {
        const res = mapearResultadosTMDB({
            results: [
                { id: 1, original_title: 'Sin fecha', release_date: '', poster_path: null },
                { id: null, title: 'Sin id' },
                { id: 2 }
            ]
        });
        expect(res).toHaveLength(1);

        const combinadas = deduplicarPelis(
            [{ tmdb_id: 1, title: 'A' }],
            [
                { tmdb_id: 1, title: 'A repetida' },
                { tmdb_id: 2, title: 'B' }
            ]
        );
        expect(combinadas.map((p) => p.tmdb_id)).toEqual([1, 2]);
    });

    it('buscarPelisTMDB soporta paginación y devuelve totales', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                page: 2,
                total_pages: 5,
                total_results: 98,
                results: [{ id: 42, title: 'Shrek 2', release_date: '2004-05-19' }]
            })
        });

        const res = await buscarPelisTMDB('Shrek', { page: 2, fetchImpl: fetchMock });
        expect(res.error).toBeNull();
        expect(fetchMock).toHaveBeenCalledWith('/api/pelis?query=Shrek&page=2');
        expect(res.page).toBe(2);
        expect(res.totalPages).toBe(5);
        expect(res.totalResults).toBe(98);
    });

    it('explorarPelisTMDB combina múltiples géneros, orden, década, nota mínima, idioma y similares', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                page: 1,
                total_pages: 10,
                total_results: 200,
                results: [{ id: 7, title: 'About Time', release_date: '2013-09-04', vote_average: 7.9 }]
            })
        });

        await explorarPelisTMDB(
            {
                genres: ['10749', '35'],
                sort: 'vote_average.desc',
                yearFrom: '2010',
                yearTo: '2019',
                minRating: '7.5',
                lang: 'en',
                page: 2
            },
            { fetchImpl: fetchMock }
        );
        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/pelis?mode=discover&genres=10749%2C35&sort=vote_average.desc&year_from=2010&year_to=2019&min_rating=7.5&lang=en&page=2'
        );

        await explorarPelisTMDB({ mode: 'similar', movieId: 27205 }, { fetchImpl: fetchMock });
        expect(fetchMock).toHaveBeenLastCalledWith('/api/pelis?mode=similar&movie_id=27205');
    });

    it('mezclarDelDia cambia el orden entre días distintos y se mantiene estable el mismo día', () => {
        const lista = Array.from({ length: 12 }, (_, i) => ({ tmdb_id: i + 1, title: `Peli ${i + 1}` }));
        const dia1a = mezclarDelDia(lista, 'trending', new Date(2026, 11, 12));
        const dia1b = mezclarDelDia(lista, 'trending', new Date(2026, 11, 12));
        const dia2 = mezclarDelDia(lista, 'trending', new Date(2026, 11, 13));

        expect(dia1a.map((p) => p.tmdb_id)).toEqual(dia1b.map((p) => p.tmdb_id));
        expect(dia1a.map((p) => p.tmdb_id)).not.toEqual(dia2.map((p) => p.tmdb_id));

        const p = paginaBaseDelDia('trending', 3, new Date(2026, 11, 12));
        expect(p).toBeGreaterThanOrEqual(1);
        expect(p).toBeLessThanOrEqual(3);
    });
});
