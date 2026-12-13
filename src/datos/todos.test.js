import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase.js', () => ({
    supabase: { from: vi.fn(), channel: vi.fn() }
}));

import { contarPendientes } from './todos.js';

describe('todos', () => {
    it('cuenta pendientes, hechos y total', () => {
        expect(contarPendientes([])).toEqual({ pendientes: 0, hechos: 0, total: 0 });
        expect(
            contarPendientes([
                { id: '1', done: false },
                { id: '2', done: true },
                { id: '3', done: false }
            ])
        ).toEqual({ pendientes: 2, hechos: 1, total: 3 });
    });
});
