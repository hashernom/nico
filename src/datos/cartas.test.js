import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase.js', () => ({
    supabase: { from: vi.fn(), channel: vi.fn() }
}));

import { formatearFechaCarta, ordenarCartas } from './cartas.js';

describe('cartas', () => {
    it('ordena por written_on descendente y deja sin fecha al final', () => {
        const items = [
            { id: '1', written_on: null, created_at: '2025-08-01T00:00:00Z' },
            { id: '2', written_on: '2025-04-04', created_at: '2025-04-04T00:00:00Z' },
            { id: '3', written_on: '2025-06-15', created_at: '2025-06-15T00:00:00Z' }
        ];
        expect(ordenarCartas(items).map((c) => c.id)).toEqual(['3', '2', '1']);
    });

    it('formatea fecha ISO en español y maneja valores vacíos', () => {
        expect(formatearFechaCarta(null)).toBe('Sin fecha');
        expect(formatearFechaCarta('2025-04-04')).toBe('4 de abril de 2025');
        expect(formatearFechaCarta('2026-12-01')).toBe('1 de diciembre de 2026');
    });
});
