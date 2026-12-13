// Capa de datos para Galería (fotos + videos) y Jardín cronológico.
// Sin DOM. Usa la tabla `photos` y el bucket `fotos` de Supabase.

import { supabase } from '../lib/supabase.js';
import { comprimirImagen, formatearPeso, nombreUnico } from '../lib/imagen.js';
import { conReintentos, suscribirEnVivo } from '../lib/vivo.js';
import { avisarSiHayNovedad, masReciente } from './novedades.js';

export const BUCKET_FOTOS = 'fotos';
export const MAX_BYTES_VIDEO = 50 * 1024 * 1024; // 50 MB (límite free tier Supabase)

const EXTENSIONES_VIDEO = new Set(['mp4', 'webm', 'mov', 'm4v']);
const MESES_TITULO = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export function esVideo(rutaONombre) {
    if (!rutaONombre || typeof rutaONombre !== 'string') return false;
    const match = /\.([a-z0-9]+)(?:\?.*)?$/i.exec(rutaONombre.trim());
    return match ? EXTENSIONES_VIDEO.has(match[1].toLowerCase()) : false;
}

export function tipoMedio(rutaONombre) {
    return esVideo(rutaONombre) ? 'video' : 'foto';
}

export function extensionDeArchivo(file) {
    const nombre = file?.name ?? '';
    const match = /\.([a-z0-9]+)$/i.exec(nombre.trim());
    if (match) return match[1].toLowerCase();

    const mime = file?.type ?? '';
    if (mime === 'video/mp4') return 'mp4';
    if (mime === 'video/webm') return 'webm';
    if (mime === 'video/quicktime') return 'mov';
    if (mime === 'image/png') return 'png';
    if (mime === 'image/webp') return 'webp';
    return 'jpg';
}

export function validarVideo(file) {
    const esTipoVideo = Boolean(file?.type?.startsWith('video/')) || esVideo(file?.name);
    if (!esTipoVideo) {
        throw new Error('Formato de video no soportado (usá MP4, WebM o MOV).');
    }
    if ((file?.size ?? 0) > MAX_BYTES_VIDEO) {
        throw new Error(
            `El video pesa ${formatearPeso(file.size)} y el máximo permitido es 50 MB.`
        );
    }
}

export function urlPublica(storagePath) {
    return supabase.storage.from(BUCKET_FOTOS).getPublicUrl(storagePath).data.publicUrl;
}

export function ordenarFotos(fotos, orden = 'album') {
    const copia = [...(fotos ?? [])];
    if (orden === 'nuevas') {
        return copia.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
    }
    if (orden === 'viejas') {
        return copia.sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''));
    }
    return copia;
}

export function proximoSortIndex(fotos) {
    return (fotos ?? []).reduce((max, f) => Math.max(max, f.sort_index ?? 0), -1) + 1;
}

function fechaReferencia(foto) {
    if (foto?.taken_on && /^\d{4}-\d{2}/.test(foto.taken_on)) {
        return foto.taken_on.slice(0, 10);
    }
    if (foto?.created_at && /^\d{4}-\d{2}/.test(foto.created_at)) {
        return foto.created_at.slice(0, 10);
    }
    return null;
}

/**
 * Agrupa fotos/videos por mes cronológicamente para la app Jardín.
 * Usa `taken_on` si existe y cae a `created_at`. Los ítems sin fecha van al final.
 */
export function agruparPorMes(fotos) {
    const mapa = new Map();

    for (const foto of fotos ?? []) {
        const fecha = fechaReferencia(foto);
        const clave = fecha ? fecha.slice(0, 7) : 'sin-fecha';
        if (!mapa.has(clave)) {
            mapa.set(clave, []);
        }
        mapa.get(clave).push({ foto, fecha: fecha ?? '' });
    }

    const claves = [...mapa.keys()].sort((a, b) => {
        if (a === 'sin-fecha') return 1;
        if (b === 'sin-fecha') return -1;
        return a.localeCompare(b);
    });

    return claves.map((clave) => {
        const entradas = mapa.get(clave).sort((a, b) => a.fecha.localeCompare(b.fecha));
        if (clave === 'sin-fecha') {
            return {
                clave,
                anio: null,
                mes: null,
                etiqueta: 'Sin fecha',
                items: entradas.map((e) => e.foto)
            };
        }
        const [anioStr, mesStr] = clave.split('-');
        const anio = Number(anioStr);
        const mes = Number(mesStr);
        return {
            clave,
            anio,
            mes,
            etiqueta: `${MESES_TITULO[mes - 1] ?? mesStr} ${anio}`,
            items: entradas.map((e) => e.foto)
        };
    });
}

export async function cargarFotos() {
    const { data, error } = await conReintentos(() =>
        supabase
            .from('photos')
            .select('*')
            .order('sort_index', { ascending: true })
            .order('created_at', { ascending: true })
    );

    if (error) return { data: null, error };
    avisarSiHayNovedad('galeria', masReciente(data));
    return { data, error: null };
}

export async function subirMedio({
    archivo,
    caption = '',
    takenOn = null,
    fotosExistentes = [],
    alProgreso = () => {}
}) {
    const esVid = Boolean(archivo?.type?.startsWith('video/')) || esVideo(archivo?.name);

    let payload = archivo;
    let extension;
    let contentType;

    if (esVid) {
        validarVideo(archivo);
        extension = extensionDeArchivo(archivo);
        contentType = archivo.type || `video/${extension === 'mov' ? 'quicktime' : extension}`;
        alProgreso(`Subiendo video (${formatearPeso(archivo.size)})...`);
    } else {
        alProgreso('Procesando imagen...');
        const comprimida = await comprimirImagen(archivo);
        payload = comprimida.blob;
        extension = comprimida.extension;
        contentType = payload.type || 'image/jpeg';
        alProgreso(`Subiendo (${formatearPeso(archivo.size)} → ${formatearPeso(payload.size)})...`);
    }

    const ruta = nombreUnico(extension);
    const { error: errorSubida } = await supabase.storage
        .from(BUCKET_FOTOS)
        .upload(ruta, payload, { contentType });

    if (errorSubida) return { data: null, error: errorSubida };

    const { data, error: errorFila } = await supabase
        .from('photos')
        .insert({
            storage_path: ruta,
            caption: caption.trim(),
            taken_on: takenOn || null,
            sort_index: proximoSortIndex(fotosExistentes)
        })
        .select()
        .single();

    if (errorFila) return { data: null, error: errorFila };
    return { data, error: null };
}

export async function borrarFoto(foto) {
    const { error: errorStorage } = await supabase.storage
        .from(BUCKET_FOTOS)
        .remove([foto.storage_path]);
    if (errorStorage) {
        console.error('Error borrando archivo en Storage:', errorStorage.message);
    }
    const { error } = await supabase.from('photos').delete().eq('id', foto.id);
    return { error };
}

export function suscribirFotos(alCambiar) {
    return suscribirEnVivo('photos', alCambiar);
}
