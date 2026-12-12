// Estado de novedades (sin DOM): compara el created_at más reciente de cada
// sección contra la última vez que se abrió en este dispositivo.

const PREFIJO = 'jardin-visto-';

export const SECCIONES_CON_DATOS = ['galeria', 'eventos', 'todos', 'cartas', 'musica', 'pelis'];

let seccionAbiertaId = null;
const estado = {};
const suscriptores = new Set();

function obtenerStorage(storage) {
    if (storage) return storage;
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
        ? globalThis.localStorage
        : null;
}

function notificar() {
    const copia = { ...estado };
    suscriptores.forEach((cb) => cb(copia));
}

export function reiniciarNovedadesParaTest() {
    seccionAbiertaId = null;
    for (const key of Object.keys(estado)) delete estado[key];
    suscriptores.clear();
}

export function setSeccionAbierta(seccionId) {
    seccionAbiertaId = seccionId ?? null;
}

export function hayNovedad(seccionId) {
    return Boolean(estado[seccionId]);
}

export function novedadesActuales() {
    return { ...estado };
}

export function alCambiarNovedades(callback) {
    suscriptores.add(callback);
    callback({ ...estado });
    return () => suscriptores.delete(callback);
}

export function inicializarPrimeraVez(storage) {
    const st = obtenerStorage(storage);
    if (!st) return;

    const yaConfigurado = SECCIONES_CON_DATOS.some((id) => st.getItem(PREFIJO + id));
    if (yaConfigurado) return;

    const ahora = new Date().toISOString();
    SECCIONES_CON_DATOS.forEach((id) => st.setItem(PREFIJO + id, ahora));
}

export function marcarVisto(seccionId, storage) {
    const st = obtenerStorage(storage);
    if (st) st.setItem(PREFIJO + seccionId, new Date().toISOString());

    if (estado[seccionId] !== false) {
        estado[seccionId] = false;
        notificar();
    }
}

export function avisarSiHayNovedad(seccionId, fechaMasReciente, storage) {
    if (seccionId === seccionAbiertaId) {
        marcarVisto(seccionId, storage);
        return;
    }

    if (!fechaMasReciente) {
        if (estado[seccionId] !== false) {
            estado[seccionId] = false;
            notificar();
        }
        return;
    }

    const st = obtenerStorage(storage);
    const ultimaVisita = st ? st.getItem(PREFIJO + seccionId) : null;
    const hayAlgoNuevo = !ultimaVisita || new Date(fechaMasReciente) > new Date(ultimaVisita);

    if (estado[seccionId] !== hayAlgoNuevo) {
        estado[seccionId] = hayAlgoNuevo;
        notificar();
    }
}

export function masReciente(filas) {
    if (!filas || filas.length === 0) return null;
    return filas.reduce(
        (max, fila) => (fila.created_at > max ? fila.created_at : max),
        filas[0].created_at
    );
}
