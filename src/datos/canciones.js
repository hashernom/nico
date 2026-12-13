// Capa de datos para Música (tabla `songs`). Sin DOM.

import { supabase } from '../lib/supabase.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

// Solo http(s) para impedir esquemas ejecutables como javascript:.
export function urlSegura(valor) {
    if (!valor) return null;
    try {
        const url = new URL(valor);
        return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
    } catch {
        return null;
    }
}

export async function cargarCanciones() {
    const { data, error } = await conReintentos(() =>
        supabase.from('songs').select('*').order('created_at', { ascending: true })
    );

    if (error) return { data: null, error };
    avisarSiHayNovedad('musica', masReciente(data));
    return { data, error: null };
}

export async function crearCancion({ title, url = '', note = '' }) {
    const titulo = (title ?? '').trim();
    if (!titulo) {
        return { data: null, error: new Error('El título no puede estar vacío') };
    }

    const urlLimpia = (url ?? '').trim();
    if (urlLimpia && !urlSegura(urlLimpia)) {
        return {
            data: null,
            error: new Error('El link tiene que empezar con http:// o https://')
        };
    }

    const { data, error } = await supabase
        .from('songs')
        .insert({
            title: titulo,
            url: urlLimpia || null,
            note: (note ?? '').trim() || null
        })
        .select()
        .single();

    return { data, error };
}

export async function borrarCancion(id) {
    const { error } = await supabase.from('songs').delete().eq('id', id);
    return { error };
}

export function suscribirCanciones(alCambiar) {
    return suscribirEnVivo('songs', alCambiar);
}
