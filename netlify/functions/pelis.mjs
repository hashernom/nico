// Proxy a TMDB para la app Pelis (el token nunca llega al navegador).
// Endpoint expuesto en /api/pelis (ver redirect en netlify.toml).
// Soporta paginación real (20 por página, page=1..500), búsqueda, colecciones,
// similares por película y descubrimiento con filtros combinables (géneros, orden,
// década/años, nota mínima e idioma original).

const TMDB_BASE = 'https://api.themoviedb.org/3';

const ORDENES_VALIDOS = new Set([
    'popularity.desc',
    'vote_average.desc',
    'primary_release_date.desc',
    'vote_count.desc'
]);

const IDIOMAS_VALIDOS = new Set(['es', 'en', 'ja', 'ko', 'fr', 'it', 'pt']);

function hoyISO() {
    return new Date().toISOString().slice(0, 10);
}

export default async function handler(request) {
    if (request.method !== 'GET') {
        return Response.json({ error: 'Método no permitido' }, { status: 405 });
    }

    const token = process.env.TMDB_TOKEN;
    if (!token) {
        return Response.json(
            { error: 'Falta configurar TMDB_TOKEN en las variables de entorno de Netlify' },
            { status: 503 }
        );
    }

    const url = new URL(request.url);
    const query = (url.searchParams.get('query') ?? '').trim();
    const mode = (url.searchParams.get('mode') ?? '').trim();
    const movieId = (url.searchParams.get('movie_id') ?? '').trim();
    const genresRaw = (url.searchParams.get('genres') ?? url.searchParams.get('genre') ?? '').trim();
    const sort = (url.searchParams.get('sort') ?? '').trim();
    const yearFrom = (url.searchParams.get('year_from') ?? '').trim();
    const yearTo = (url.searchParams.get('year_to') ?? '').trim();
    const minRating = Number(url.searchParams.get('min_rating') ?? 0);
    const lang = (url.searchParams.get('lang') ?? '').trim();
    const pageNum = Math.max(1, Math.min(500, Number(url.searchParams.get('page') ?? 1) || 1));

    const hayFiltrosDiscover = Boolean(
        genresRaw || sort || yearFrom || yearTo || minRating > 0 || lang
    );

    let destino;
    if (query) {
        destino = new URL(`${TMDB_BASE}/search/movie`);
        destino.searchParams.set('query', query);
        destino.searchParams.set('include_adult', 'false');
    } else if (mode === 'similar' && /^\d+$/.test(movieId)) {
        destino = new URL(`${TMDB_BASE}/movie/${movieId}/recommendations`);
    } else if (hayFiltrosDiscover || mode === 'discover') {
        destino = new URL(`${TMDB_BASE}/discover/movie`);
        destino.searchParams.set('include_adult', 'false');
        destino.searchParams.set('include_video', 'false');

        const ordenFinal = ORDENES_VALIDOS.has(sort) ? sort : 'popularity.desc';
        destino.searchParams.set('sort_by', ordenFinal);

        if (genresRaw) {
            const ids = genresRaw
                .split(',')
                .map((s) => s.trim())
                .filter((s) => /^\d+$/.test(s));
            if (ids.length > 0) {
                destino.searchParams.set('with_genres', ids.join(','));
            }
        }

        // Evita películas sin votos o sin estrenar todavía
        const minVotos =
            ordenFinal === 'vote_average.desc'
                ? 300
                : ordenFinal === 'primary_release_date.desc'
                  ? 40
                  : 80;
        destino.searchParams.set('vote_count.gte', String(minVotos));

        if (minRating > 0 && minRating <= 9.5) {
            destino.searchParams.set('vote_average.gte', String(minRating));
        }

        if (/^\d{4}$/.test(yearFrom)) {
            destino.searchParams.set('primary_release_date.gte', `${yearFrom}-01-01`);
        }
        if (/^\d{4}$/.test(yearTo)) {
            destino.searchParams.set('primary_release_date.lte', `${yearTo}-12-31`);
        } else if (ordenFinal === 'primary_release_date.desc') {
            destino.searchParams.set('primary_release_date.lte', hoyISO());
        }

        if (IDIOMAS_VALIDOS.has(lang)) {
            destino.searchParams.set('with_original_language', lang);
        }
    } else if (mode === 'now_playing') {
        destino = new URL(`${TMDB_BASE}/movie/now_playing`);
    } else if (mode === 'popular') {
        destino = new URL(`${TMDB_BASE}/movie/popular`);
    } else if (mode === 'top_rated') {
        destino = new URL(`${TMDB_BASE}/movie/top_rated`);
    } else if (mode === 'trending') {
        destino = new URL(`${TMDB_BASE}/trending/movie/week`);
    } else {
        return Response.json({ results: [], page: 1, total_pages: 0, total_results: 0 }, { status: 200 });
    }

    destino.searchParams.set('language', 'es-ES');
    destino.searchParams.set('page', String(pageNum));

    const headers = { Accept: 'application/json' };
    if (token.includes('.')) {
        headers.Authorization = `Bearer ${token}`;
    } else {
        destino.searchParams.set('api_key', token);
    }

    try {
        const resp = await fetch(destino.toString(), { headers });

        if (!resp.ok) {
            return Response.json(
                { error: `TMDB devolvió ${resp.status}` },
                { status: resp.status }
            );
        }

        const data = await resp.json();
        return Response.json(
            {
                results: Array.isArray(data.results) ? data.results : [],
                page: Number(data.page) || pageNum,
                total_pages: Math.min(500, Number(data.total_pages) || 1),
                total_results: Number(data.total_results) || 0
            },
            {
                status: 200,
                headers: { 'Cache-Control': 'public, max-age=300' }
            }
        );
    } catch (err) {
        return Response.json(
            { error: err.message || 'No se pudo contactar a TMDB' },
            { status: 502 }
        );
    }
}
