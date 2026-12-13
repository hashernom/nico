// Lógica pura para el gadget "Recuerdo al azar" (Vista Photo Slideshow).
// Filtra imágenes válidas (excluye videos) y elige recuerdos evitando repetir el actual.

import { esVideo } from './fotos.js';

export function filtrarFotosParaMarco(items) {
    return (items ?? []).filter(
        (item) => item && typeof item.storage_path === 'string' && item.storage_path.trim() !== '' && !esVideo(item.storage_path)
    );
}

export function elegirSiguienteFoto(fotos, idActual = null, rng = Math.random) {
    if (!fotos || fotos.length === 0) return null;
    if (fotos.length === 1) return fotos[0];

    const candidatas = idActual != null ? fotos.filter((f) => f.id !== idActual) : fotos;
    const pool = candidatas.length > 0 ? candidatas : fotos;
    const idx = Math.floor(rng() * pool.length) % pool.length;
    return pool[idx];
}

export function etiquetaRecuerdo(foto) {
    if (!foto) return 'Recuerdo';
    const caption = (foto.caption ?? '').trim();
    if (caption) return caption;

    const fecha = foto.taken_on || foto.created_at;
    if (fecha && /^\d{4}-\d{2}-\d{2}/.test(fecha)) {
        const [anio, mes, dia] = fecha.slice(0, 10).split('-');
        const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        const nombreMes = meses[Number(mes) - 1] ?? mes;
        return `${Number(dia)} ${nombreMes} ${anio}`;
    }

    return 'Nuestro recuerdo';
}
