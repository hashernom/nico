import { supabase } from './supabase.js';

const canalesPorTabla = new Map();

/**
 * Reintenta una consulta a Supabase con espera creciente. Sin esto, un
 * primer intento fallido en red móvil (común al arrancar, o si el proyecto
 * de Supabase estaba dormido tras la pausa por inactividad) dejaba el
 * módulo en "error al cargar" hasta que alguien recargaba la página.
 */
export async function conReintentos(consulta, { intentos = 3, esperaMs = 800 } = {}) {
    let ultimoError = null;
    for (let intento = 0; intento < intentos; intento++) {
        const { data, error } = await consulta();
        if (!error) return { data, error: null };
        ultimoError = error;
        if (intento < intentos - 1) {
            await new Promise((r) => setTimeout(r, esperaMs * (intento + 1)));
        }
    }
    return { data: null, error: ultimoError };
}

/**
 * Suscribe una tabla a cambios en vivo compartiendo un único canal de Supabase
 * por tabla (multiplexado). Así múltiples módulos (ej. Marco de recuerdos,
 * Galería y Jardín) pueden escuchar `photos` sin colisionar en `subscribe()`.
 */
export function suscribirEnVivo(tabla, alCambiar) {
    let entrada = canalesPorTabla.get(tabla);

    if (!entrada) {
        const listeners = new Set();
        const notificarTodos = () => {
            for (const fn of listeners) {
                try {
                    fn();
                } catch (err) {
                    console.error(`Error en listener de ${tabla}:`, err);
                }
            }
        };

        const canal = supabase
            .channel(`${tabla}-vivo`)
            .on('postgres_changes', { event: '*', schema: 'public', table: tabla }, notificarTodos)
            .subscribe((estado) => {
                if (estado === 'SUBSCRIBED') notificarTodos();
            });

        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) notificarTodos();
            });
        }

        entrada = { canal, listeners };
        canalesPorTabla.set(tabla, entrada);
    }

    entrada.listeners.add(alCambiar);
    return entrada.canal;
}

/** Pinta el estado de error con un botón para reintentar a mano. */
export function pintarError(contenedor, mensaje, reintentar) {
    contenedor.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'galeria-error';
    p.textContent = mensaje;

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'reintentar-btn';
    boton.textContent = 'Reintentar';
    boton.addEventListener('click', reintentar);

    p.appendChild(document.createElement('br'));
    p.appendChild(boton);
    contenedor.appendChild(p);
}
