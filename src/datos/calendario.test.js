import { describe, expect, it } from 'vitest';
import {
    construirCeldasMes,
    fechasOrdenadas,
    formatearClaveLarga,
    indexarFechasRegistradas
} from './calendario.js';

describe('calendario — indexación de fechas registradas y grilla mensual', () => {
    it('indexa hitos, eventos, cartas y agrupa fotos del mismo día', () => {
        const mapa = indexarFechasRegistradas({
            eventos: [{ title: 'Primer viaje', happened_on: '2025-08-10' }],
            cartas: [{ body: 'Te quiero mucho', written_on: '2025-08-10' }],
            fotos: [
                { taken_on: '2025-08-10', caption: 'Atardecer' },
                { taken_on: '2025-08-10', caption: 'Cena' },
                { taken_on: null, caption: 'Sin fecha' }
            ]
        });

        expect(mapa.has('2025-04-04')).toBe(true);
        const del10 = mapa.get('2025-08-10');
        expect(del10).toHaveLength(3);
        expect(del10.map((e) => e.tipo)).toEqual(['evento', 'carta', 'foto']);
        expect(del10[2].titulo).toBe('Atardecer (+1)');
    });

    it('genera siempre 42 celdas empezando en lunes', () => {
        // Diciembre 2026 empieza un martes (2026-12-01) -> celda 0 debe ser lunes 2026-11-30
        const celdas = construirCeldasMes(2026, 11);
        expect(celdas).toHaveLength(42);
        expect(celdas[0].clave).toBe('2026-11-30');
        expect(celdas[0].enMesActual).toBe(false);
        expect(celdas[1].clave).toBe('2026-12-01');
        expect(celdas[1].enMesActual).toBe(true);
    });

    it('ordena fechas cronológicamente y formatea clave larga en español', () => {
        const mapa = indexarFechasRegistradas({
            eventos: [{ title: 'A', happened_on: '2026-01-15' }]
        });
        expect(fechasOrdenadas(mapa)).toEqual(['2025-04-04', '2026-01-15']);
        expect(formatearClaveLarga('2025-04-04')).toBe('4 de abril de 2025');
    });
});
