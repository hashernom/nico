// Datos de visitas del mes (sin DOM ni Copa de las Casas).
// Solo cuenta visitas con sesión iniciada; leer siempre es público.

import { supabase } from '../lib/supabase.js';
import { NOMBRES } from '../lib/autores.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';

export const TOPE_VISITAS = 30;
export const SEGMENTOS_VISITAS = 8;
export const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

let visitaRegistrada = false;

export function inicioDelMes(ahora = new Date()) {
    return new Date(ahora.getFullYear(), ahora.getMonth(), 1).toISOString();
}

export function contarVisitasPorPersona(filas, nombres = NOMBRES) {
    const conteo = {};
    for (const fila of filas ?? []) {
        conteo[fila.created_by] = (conteo[fila.created_by] || 0) + 1;
    }

    return Object.entries(nombres).map(([uuid, nombre]) => {
        const cantidad = conteo[uuid] || 0;
        const proporcion = Math.min(1, cantidad / TOPE_VISITAS);
        const segmentos =
            cantidad === 0
                ? 0
                : Math.min(
                      SEGMENTOS_VISITAS,
                      Math.max(1, Math.round((cantidad / TOPE_VISITAS) * SEGMENTOS_VISITAS))
                  );
        return { uuid, nombre, cantidad, proporcion, segmentos };
    });
}

export async function registrarVisitaUnaVez(userId) {
    if (!userId || visitaRegistrada) return { registrada: false, error: null };
    visitaRegistrada = true;

    const { error } = await supabase.from('visitas').insert({ created_by: userId });
    if (error) {
        visitaRegistrada = false;
        return { registrada: false, error };
    }
    return { registrada: true, error: null };
}

export async function cargarVisitasDelMes(ahora = new Date()) {
    const { data, error } = await conReintentos(() =>
        supabase
            .from('visitas')
            .select('created_by')
            .gte('created_at', inicioDelMes(ahora))
    );

    if (error) return { data: null, resumen: null, error };
    return {
        data,
        resumen: contarVisitasPorPersona(data),
        mes: MESES[ahora.getMonth()],
        error: null
    };
}

export function suscribirVisitas(alCambiar) {
    return suscribirEnVivo('visitas', alCambiar);
}
