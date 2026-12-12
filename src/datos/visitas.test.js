import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase.js', () => ({
    supabase: {
        from: vi.fn(),
        channel: vi.fn()
    }
}));

import {
    SEGMENTOS_VISITAS,
    TOPE_VISITAS,
    contarVisitasPorPersona,
    inicioDelMes
} from './visitas.js';

const SANTI = 'fd0f3964-19c5-4092-89c2-5ab1a4de5330';
const NICO = '4f5227e5-d156-486a-be0e-97fe2e3e416b';

describe('visitas', () => {
    it('inicioDelMes devuelve el primer día del mes a las 00:00 locales en ISO', () => {
        const fecha = new Date(2026, 11, 12, 16, 30, 0);
        const esperado = new Date(2026, 11, 1, 0, 0, 0).toISOString();
        expect(inicioDelMes(fecha)).toBe(esperado);
    });

    it('cuenta visitas por persona y calcula segmentos respetando 0 vacío y tope máximo', () => {
        const filas = [
            { created_by: SANTI },
            { created_by: SANTI },
            { created_by: 'otro-uuid-ignorado' },
            ...Array.from({ length: TOPE_VISITAS + 10 }, () => ({ created_by: NICO }))
        ];

        const resumen = contarVisitasPorPersona(filas);
        const santi = resumen.find((r) => r.uuid === SANTI);
        const nico = resumen.find((r) => r.uuid === NICO);

        expect(santi).toMatchObject({ nombre: 'Santi', cantidad: 2 });
        expect(santi.segmentos).toBeGreaterThanOrEqual(1);
        expect(santi.segmentos).toBeLessThanOrEqual(SEGMENTOS_VISITAS);

        expect(nico).toMatchObject({
            nombre: 'Nico',
            cantidad: TOPE_VISITAS + 10,
            segmentos: SEGMENTOS_VISITAS,
            proporcion: 1
        });
    });

    it('deja 0 segmentos cuando la persona tiene 0 visitas', () => {
        const resumen = contarVisitasPorPersona([]);
        for (const item of resumen) {
            expect(item.cantidad).toBe(0);
            expect(item.segmentos).toBe(0);
            expect(item.proporcion).toBe(0);
        }
    });
});
