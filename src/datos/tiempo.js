// Lógica pura de contadores para la app Tiempo.
// Fechas fijas: no vale la pena una tabla para esto.

export const FECHA_INICIO = new Date(2025, 3, 4, 0, 0); // 4 de abril de 2025

// El contador de casados (21 de febrero de 2026) queda pausado en cero a pedido.
export const FECHA_CASADOS = new Date(2026, 1, 21, 0, 0);

const DIAS_POR_MES = 30.44;

export const DURACION_CERO = Object.freeze({
    enEspera: false,
    meses: 0,
    dias: 0,
    horas: 0,
    minutos: 0,
    segundos: 0
});

export function partirDuracion(ms) {
    const positivo = Math.max(0, ms);
    const dias = Math.floor(positivo / (1000 * 60 * 60 * 24));
    return {
        meses: Math.floor(dias / DIAS_POR_MES),
        dias,
        horas: Math.floor((positivo / (1000 * 60 * 60)) % 24),
        minutos: Math.floor((positivo / (1000 * 60)) % 60),
        segundos: Math.floor((positivo / 1000) % 60)
    };
}

export function estadoContador(desde, ahora = Date.now()) {
    const diff = ahora - desde.getTime();
    if (diff < 0) {
        return { enEspera: true, ...partirDuracion(Math.abs(diff)) };
    }
    return { enEspera: false, ...partirDuracion(diff) };
}
