// Proxy a TMDB para la app Pelis (el token nunca llega al navegador).
// Endpoint expuesto en /api/pelis?query=... (ver redirect en netlify.toml).

const TMDB_SEARCH_URL = 'https://api.themoviedb.org/3/search/movie';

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
    if (!query) {
        return Response.json({ results: [] }, { status: 200 });
    }

    const destino = new URL(TMDB_SEARCH_URL);
    destino.searchParams.set('query', query);
    destino.searchParams.set('language', 'es-ES');
    destino.searchParams.set('include_adult', 'false');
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
                headers: { 'Cache-Control': 'no-store' }
            }
        );
    } catch (err) {
        return Response.json(
            { error: err.message || 'No se pudo contactar a TMDB' },
            { status: 502 }
        );
    }
}
