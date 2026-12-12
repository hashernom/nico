import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase.js', () => ({
    supabase: { from: vi.fn(), channel: vi.fn() }
}));

import { ordenarEventos } from './eventos.js';

describe('eventos', () => {
    it('ordena por happened_on ascendente dejando sin fecha al final', () => {
        const items = [
            { id: '1', title: 'Sin fecha', happened_on: null },
            { id: '2', title: 'Segundo', happened_on: '2025-05-10' },
            { id: '3', title: 'Primero', happened_on: '2025-04-04' }
        ];

        const ordenados = ordenarEventos(items);
        expect(ordenados.map((e) => e.id)).toEqual(['3', '2', '1']);
        // No muta el arreglo original
        expect(items.map((e) => e.id)).toEqual(['1', '2', '3']);
    });
});
