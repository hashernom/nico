// Capa de datos para Eventos (tabla `events`). Sin DOM.

import { supabase } from '../lib/supabase.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

export function ordenarEventos(items) {
    return [...(items ?? [])].sort((a, b) => {
        if (!a.happened_on && !b.happened_on) return 0;
        if (!a.happened_on) return 1;
        if (!b.happened_on) return -1;
        return a.happened_on.localeCompare(b.happened_on);
    });
}

export async function cargarEventos() {
    const { data, error } = await conReintentos(() =>
        supabase
            .from('events')
            .select('*')
            .order('happened_on', { ascending: true, nullsFirst: false })
    );

    if (error) return { data: null, error };
    avisarSiHayNovedad('eventos', masReciente(data));
    return { data, error: null };
}

export async function crearEvento({ title, happenedOn = null }) {
    const tituloLimpio = (title ?? '').trim();
    if (!tituloLimpio) {
        return { data: null, error: new Error('El título del evento no puede estar vacío') };
    }

    const { data, error } = await supabase
        .from('events')
        .insert({ title: tituloLimpio, happened_on: happenedOn || null })
        .select()
        .single();

    return { data, error };
}

export async function borrarEvento(id) {
    const { error } = await supabase.from('events').delete().eq('id', id);
    return { error };
}

export function suscribirEventos(alCambiar) {
    return suscribirEnVivo('events', alCambiar);
}
