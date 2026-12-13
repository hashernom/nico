import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    SECCIONES_CON_DATOS,
    alCambiarNovedades,
    avisarSiHayNovedad,
    hayNovedad,
    inicializarPrimeraVez,
    marcarVisto,
    masReciente,
    reiniciarNovedadesParaTest,
    setSeccionAbierta
} from './novedades.js';

function crearStorageMemoria() {
    const mapa = new Map();
    return {
        getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
        setItem: (k, v) => mapa.set(k, String(v)),
        removeItem: (k) => mapa.delete(k),
        clear: () => mapa.clear()
    };
}

describe('novedades', () => {
    let storage;

    beforeEach(() => {
        storage = crearStorageMemoria();
        reiniciarNovedadesParaTest();
    });

    it('masReciente devuelve el created_at más nuevo o null si está vacío', () => {
        expect(masReciente([])).toBeNull();
        expect(masReciente(null)).toBeNull();
        expect(
            masReciente([
                { created_at: '2026-01-01T10:00:00Z' },
                { created_at: '2026-05-12T08:30:00Z' },
                { created_at: '2026-03-04T15:00:00Z' }
            ])
        ).toBe('2026-05-12T08:30:00Z');
    });

    it('inicializarPrimeraVez marca todas las secciones solo si no hay marcas previas', () => {
        inicializarPrimeraVez(storage);
        for (const id of SECCIONES_CON_DATOS) {
            expect(storage.getItem(`jardin-visto-${id}`)).toBeTruthy();
        }

        storage.setItem('jardin-visto-galeria', '2025-01-01T00:00:00.000Z');
        inicializarPrimeraVez(storage);
        expect(storage.getItem('jardin-visto-galeria')).toBe('2025-01-01T00:00:00.000Z');
    });

    it('prende y apaga la insignia según la última visita y notifica suscriptores', () => {
        storage.setItem('jardin-visto-eventos', '2026-06-01T12:00:00.000Z');
        const cb = vi.fn();
        const cancelar = alCambiarNovedades(cb);

        avisarSiHayNovedad('eventos', '2026-06-02T12:00:00.000Z', storage);
        expect(hayNovedad('eventos')).toBe(true);
        expect(cb).toHaveBeenLastCalledWith(expect.objectContaining({ eventos: true }));

        marcarVisto('eventos', storage);
        expect(hayNovedad('eventos')).toBe(false);
        expect(cb).toHaveBeenLastCalledWith(expect.objectContaining({ eventos: false }));

        cancelar();
    });

    it('no prende insignia si la sección está abierta actualmente', () => {
        storage.setItem('jardin-visto-cartas', '2026-06-01T12:00:00.000Z');
        setSeccionAbierta('cartas');

        avisarSiHayNovedad('cartas', '2026-06-05T12:00:00.000Z', storage);
        expect(hayNovedad('cartas')).toBe(false);
    });

    it('apaga insignia si la tabla viene vacía (fechaMasReciente null)', () => {
        avisarSiHayNovedad('musica', '2026-06-05T12:00:00.000Z', storage);
        expect(hayNovedad('musica')).toBe(true);

        avisarSiHayNovedad('musica', null, storage);
        expect(hayNovedad('musica')).toBe(false);
    });
});
