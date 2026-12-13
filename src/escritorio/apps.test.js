import { describe, expect, it } from 'vitest';
import { APPS, obtenerApp } from './apps.js';

describe('catálogo de apps del escritorio', () => {
    it('contiene las 8 apps acordadas con IDs únicos e íconos SVG', () => {
        const ids = APPS.map((a) => a.id);
        expect(ids).toEqual([
            'tiempo',
            'galeria',
            'jardin',
            'eventos',
            'todos',
            'cartas',
            'musica',
            'pelis'
        ]);
        expect(new Set(ids).size).toBe(8);
        for (const app of APPS) {
            expect(app.icono).toContain('<svg');
            expect(obtenerApp(app.id)).toBe(app);
        }
        expect(obtenerApp('inexistente')).toBeNull();
    });
});
