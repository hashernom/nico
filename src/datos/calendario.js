// Lógica pura del calendario de la barra de tareas SNos.
// Indexa fechas registradas en la app (hitos, eventos, cartas y fotos) y genera grillas mensuales.

import { FECHA_INICIO } from './tiempo.js';

export const MESES_CALENDARIO = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const DIAS_SEMANA_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function claveFechaLocal(fecha) {
    const yyyy = fecha.getFullYear();
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export function normalizarFechaISO(valor) {
    if (!valor || typeof valor !== 'string') return null;
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(valor.trim());
    return match ? match[1] : null;
}

function resumirTexto(texto, max = 46) {
    const limpio = (texto ?? '').replace(/\s+/g, ' ').trim();
    if (!limpio) return '';
    return limpio.length > max ? `${limpio.slice(0, max - 1)}…` : limpio;
}

/**
 * Construye un mapa { 'YYYY-MM-DD': Array<{ tipo, app, etiqueta, titulo }> }
 * combinando hitos fijos, eventos, cartas y fotos con fecha.
 */
export function indexarFechasRegistradas({ eventos = [], cartas = [], fotos = [] } = {}) {
    const mapa = new Map();

    const agregar = (clave, entrada) => {
        if (!clave) return;
        if (!mapa.has(clave)) mapa.set(clave, []);
        mapa.get(clave).push(entrada);
    };

    // Hito fijo: inicio de la historia
    agregar(claveFechaLocal(FECHA_INICIO), {
        tipo: 'hito',
        app: 'tiempo',
        etiqueta: 'Hito',
        titulo: 'Empezó nuestra historia'
    });

    // Eventos
    for (const ev of eventos ?? []) {
        const clave = normalizarFechaISO(ev?.happened_on);
        if (!clave) continue;
        agregar(clave, {
            tipo: 'evento',
            app: 'eventos',
            etiqueta: 'Evento',
            titulo: resumirTexto(ev.title) || 'Evento especial'
        });
    }

    // Cartas
    for (const carta of cartas ?? []) {
        const clave = normalizarFechaISO(carta?.written_on) ?? normalizarFechaISO(carta?.created_at);
        if (!clave) continue;
        agregar(clave, {
            tipo: 'carta',
            app: 'cartas',
            etiqueta: 'Carta',
            titulo: resumirTexto(carta.body) || 'Carta guardada'
        });
    }

    // Fotos agrupadas por día (solo si tienen taken_on para reflejar la fecha real del recuerdo)
    const fotosPorDia = new Map();
    for (const foto of fotos ?? []) {
        const clave = normalizarFechaISO(foto?.taken_on);
        if (!clave) continue;
        if (!fotosPorDia.has(clave)) fotosPorDia.set(clave, []);
        fotosPorDia.get(clave).push(foto);
    }

    for (const [clave, lista] of fotosPorDia) {
        const primera = lista.find((f) => (f.caption ?? '').trim()) ?? lista[0];
        const cap = resumirTexto(primera?.caption);
        const titulo =
            lista.length === 1
                ? cap || 'Foto en Galería'
                : cap
                  ? `${cap} (+${lista.length - 1})`
                  : `${lista.length} recuerdos en Galería`;

        agregar(clave, {
            tipo: 'foto',
            app: 'galeria',
            etiqueta: 'Galería',
            titulo
        });
    }

    return mapa;
}

/**
 * Devuelve las 42 celdas (6 semanas, empezando lunes) para pintar el mes dado (mes 0..11).
 */
export function construirCeldasMes(anio, mes) {
    const primero = new Date(anio, mes, 1);
    const diaSemanaLunes = (primero.getDay() + 6) % 7; // 0 = lunes .. 6 = domingo
    const inicioGrilla = new Date(anio, mes, 1 - diaSemanaLunes);

    const celdas = [];
    for (let i = 0; i < 42; i++) {
        const d = new Date(inicioGrilla.getFullYear(), inicioGrilla.getMonth(), inicioGrilla.getDate() + i);
        celdas.push({
            clave: claveFechaLocal(d),
            dia: d.getDate(),
            anio: d.getFullYear(),
            mes: d.getMonth(),
            enMesActual: d.getMonth() === mes
        });
    }
    return celdas;
}

export function fechasOrdenadas(mapa) {
    return [...(mapa?.keys() ?? [])].sort((a, b) => a.localeCompare(b));
}

export function formatearClaveLarga(clave) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clave ?? '');
    if (!match) return clave ?? '';
    const [, anio, mes, dia] = match;
    const nombreMes = (MESES_CALENDARIO[Number(mes) - 1] ?? mes).toLowerCase();
    return `${Number(dia)} de ${nombreMes} de ${anio}`;
}
