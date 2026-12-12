// Capa de datos para To-Do compartido (tabla `todos`). Sin DOM.

import { supabase } from '../lib/supabase.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

export function contarPendientes(todos) {
    const lista = todos ?? [];
    const pendientes = lista.filter((t) => !t.done).length;
    return {
        pendientes,
        hechos: lista.length - pendientes,
        total: lista.length
    };
}

export async function cargarTodos() {
    const { data, error } = await conReintentos(() =>
        supabase.from('todos').select('*').order('created_at', { ascending: true })
    );

    if (error) return { data: null, error };
    avisarSiHayNovedad('todos', masReciente(data));
    return { data, error: null };
}

export async function crearTodo(text) {
    const texto = (text ?? '').trim();
    if (!texto) {
        return { data: null, error: new Error('La tarea no puede estar vacía') };
    }
    const { data, error } = await supabase
        .from('todos')
        .insert({ text: texto })
        .select()
        .single();
    return { data, error };
}

export async function alternarTodo(id, done) {
    const { error } = await supabase.from('todos').update({ done: Boolean(done) }).eq('id', id);
    return { error };
}

export async function borrarTodo(id) {
    const { error } = await supabase.from('todos').delete().eq('id', id);
    return { error };
}

export async function limpiarTodosHechos(ids) {
    if (!ids || ids.length === 0) return { error: null };
    const { error } = await supabase.from('todos').delete().in('id', ids);
    return { error };
}

export function suscribirTodos(alCambiar) {
    return suscribirEnVivo('todos', alCambiar);
}
