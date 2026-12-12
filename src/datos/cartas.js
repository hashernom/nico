// Capa de datos para Cartas (tabla `letters`). Sin DOM.

import { supabase } from '../lib/supabase.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

export function ordenarCartas(items) {
    return [...(items ?? [])].sort((a, b) => {
        if (!a.written_on && !b.written_on) {
            return (b.created_at ?? '').localeCompare(a.created_at ?? '');
        }
        if (!a.written_on) return 1;
        if (!b.written_on) return -1;
        const cmp = b.written_on.localeCompare(a.written_on);
        if (cmp !== 0) return cmp;
        return (b.created_at ?? '').localeCompare(a.created_at ?? '');
    });
}

export function formatearFechaCarta(fechaISO) {
    if (!fechaISO) return 'Sin fecha';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(fechaISO);
    if (!match) return fechaISO;
    const [, anio, mes, dia] = match;
    const nombreMes = MESES[Number(mes) - 1];
    if (!nombreMes) return fechaISO;
    return `${Number(dia)} de ${nombreMes} de ${anio}`;
}

export async function cargarCartas() {
    const { data, error } = await conReintentos(() =>
        supabase
            .from('letters')
            .select('*')
            .order('written_on', { ascending: false, nullsFirst: false })
            .order('created_at', { ascending: false })
    );

    if (error) return { data: null, error };
    avisarSiHayNovedad('cartas', masReciente(data));
    return { data, error: null };
}

export async function crearCarta({ body, writtenOn = null }) {
    const texto = (body ?? '').trim();
    if (!texto) {
        return { data: null, error: new Error('La carta no puede estar vacía') };
    }
    const { data, error } = await supabase
        .from('letters')
        .insert({ body: texto, written_on: writtenOn || null })
        .select()
        .single();
    return { data, error };
}

export async function borrarCarta(id) {
    const { error } = await supabase.from('letters').delete().eq('id', id);
    return { error };
}

export function suscribirCartas(alCambiar) {
    return suscribirEnVivo('letters', alCambiar);
}
