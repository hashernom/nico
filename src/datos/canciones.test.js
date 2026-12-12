import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase.js', () => ({
    supabase: { from: vi.fn(), channel: vi.fn() }
}));

import { urlSegura } from './canciones.js';

describe('canciones', () => {
    it('permite solo URLs http y https', () => {
        expect(urlSegura('https://open.spotify.com/track/123')).toBe(
            'https://open.spotify.com/track/123'
        );
        expect(urlSegura('http://youtube.com/watch?v=abc')).toBe(
            'http://youtube.com/watch?v=abc'
        );
    });

    it('rechaza esquemas peligrosos y valores inválidos', () => {
        expect(urlSegura('javascript:alert(1)')).toBeNull();
        expect(urlSegura('data:text/html,<script>alert(1)</script>')).toBeNull();
        expect(urlSegura('no-es-una-url')).toBeNull();
        expect(urlSegura('')).toBeNull();
        expect(urlSegura(null)).toBeNull();
    });
});
