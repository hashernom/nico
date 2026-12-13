// Proxy a TMDB para la app Pelis (el token nunca llega al navegador).
// Endpoint expuesto en /api/pelis (ver redirect en netlify.toml).
// Modos soportados:
//   ?query=<texto>        -> búsqueda por título
//   ?mode=trending        -> recomendadas de la semana
//   ?mode=popular         -> populares
//   ?mode=top_rated       -> mejor valoradas
//   ?genre=<id_tmdb>      -> descubrir por género

const TMDB_BASE = 'https://api.themoviedb.org/3';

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
    const genre = (url.searchParams.get('genre') ?? '').trim();

    let destino;
    if (query) {
        destino = new URL(`${TMDB_BASE}/search/movie`);
        destino.searchParams.set('query', query);
        destino.searchParams.set('include_adult', 'false');
    } else if (genre && /^\d+$/.test(genre)) {
        destino = new URL(`${TMDB_BASE}/discover/movie`);
        destino.searchParams.set('with_genres', genre);
        destino.searchParams.set('sort_by', 'popularity.desc');
        destino.searchParams.set('vote_count.gte', '120');
        destino.searchParams.set('include_adult', 'false');
    } else if (mode === 'popular') {
        destino = new URL(`${TMDB_BASE}/movie/popular`);
    } else if (mode === 'top_rated') {
        destino = new URL(`${TMDB_BASE}/movie/top_rated`);
    } else if (mode === 'trending') {
        destino = new URL(`${TMDB_BASE}/trending/movie/week`);
    } else {
        return Response.json({ results: [] }, { status: 200 });
    }

    destino.searchParams.set('language', 'es-ES');
    destino.searchParams.set('page', '1');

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
            { results: Array.isArray(data.results) ? data.results.slice(0, 12) : [] },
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
