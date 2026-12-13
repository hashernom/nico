import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockFrom = vi.fn();
const mockStorageFrom = vi.fn();

vi.mock('../lib/supabase.js', () => ({
    supabase: {
        from: (...args) => mockFrom(...args),
        storage: {
            from: (...args) => mockStorageFrom(...args)
        },
        channel: vi.fn()
    }
}));

vi.mock('../lib/imagen.js', () => ({
    comprimirImagen: vi.fn(async (file) => ({ blob: file, extension: 'jpg' })),
    nombreUnico: vi.fn((ext) => `123456-abc.${ext}`),
    formatearPeso: vi.fn((b) => `${b} B`)
}));

import {
    MAX_BYTES_VIDEO,
    agruparPorMes,
    esVideo,
    extensionDeArchivo,
    ordenarFotos,
    proximoSortIndex,
    tipoMedio,
    urlPublica,
    validarVideo
} from './fotos.js';

describe('fotos y videos', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('detecta videos por extensión (case-insensitive) y fotos por defecto', () => {
        expect(esVideo('1234-clip.mp4')).toBe(true);
        expect(esVideo('historicas/video.MOV')).toBe(true);
        expect(esVideo('clip.webm')).toBe(true);
        expect(esVideo('clip.m4v')).toBe(true);
        expect(esVideo('historicas/01-img1.jpg')).toBe(false);
        expect(esVideo('foto.PNG')).toBe(false);
        expect(esVideo('')).toBe(false);
        expect(esVideo(null)).toBe(false);

        expect(tipoMedio('clip.mp4')).toBe('video');
        expect(tipoMedio('foto.webp')).toBe('foto');
    });

    it('extrae la extensión correcta de archivos de video e imagen', () => {
        expect(extensionDeArchivo({ name: 'viaje.MOV', type: 'video/quicktime' })).toBe('mov');
        expect(extensionDeArchivo({ name: 'sin-ext', type: 'video/mp4' })).toBe('mp4');
        expect(extensionDeArchivo({ name: 'sin-ext', type: 'video/webm' })).toBe('webm');
        expect(extensionDeArchivo({ name: 'foto.png', type: 'image/png' })).toBe('png');
    });

    it('valida tamaño y formato de video', () => {
        expect(() =>
            validarVideo({ name: 'ok.mp4', type: 'video/mp4', size: 10 * 1024 * 1024 })
        ).not.toThrow();

        expect(() =>
            validarVideo({ name: 'grande.mp4', type: 'video/mp4', size: MAX_BYTES_VIDEO + 1 })
        ).toThrow(/50 MB/);

        expect(() =>
            validarVideo({ name: 'doc.pdf', type: 'application/pdf', size: 1000 })
        ).toThrow(/formato/i);
    });

    it('ordena fotos sin mutar el arreglo original', () => {
        const lista = [
            { id: '1', sort_index: 0, created_at: '2025-05-01T00:00:00Z' },
            { id: '2', sort_index: 1, created_at: '2025-04-01T00:00:00Z' },
            { id: '3', sort_index: 2, created_at: '2025-06-01T00:00:00Z' }
        ];

        expect(ordenarFotos(lista, 'album').map((f) => f.id)).toEqual(['1', '2', '3']);
        expect(ordenarFotos(lista, 'nuevas').map((f) => f.id)).toEqual(['3', '1', '2']);
        expect(ordenarFotos(lista, 'viejas').map((f) => f.id)).toEqual(['2', '1', '3']);
        expect(lista.map((f) => f.id)).toEqual(['1', '2', '3']);
    });

    it('calcula el próximo sort_index al final del álbum', () => {
        expect(proximoSortIndex([])).toBe(0);
        expect(proximoSortIndex([{ sort_index: 0 }, { sort_index: 26 }])).toBe(27);
    });

    it('agrupa fotos cronológicamente por mes para el Jardín (taken_on con fallback a created_at)', () => {
        const lista = [
            { id: 'a', taken_on: '2025-06-15', created_at: '2025-08-01T10:00:00Z' },
            { id: 'b', taken_on: '2025-04-04', created_at: '2025-08-01T10:00:00Z' },
            { id: 'c', taken_on: null, created_at: '2025-04-20T12:00:00Z' },
            { id: 'd', taken_on: null, created_at: null }
        ];

        const grupos = agruparPorMes(lista);
        expect(grupos.map((g) => g.clave)).toEqual(['2025-04', '2025-06', 'sin-fecha']);
        expect(grupos[0].items.map((i) => i.id)).toEqual(['b', 'c']);
        expect(grupos[0].etiqueta).toBe('Abril 2025');
        expect(grupos[1].items.map((i) => i.id)).toEqual(['a']);
        expect(grupos[1].etiqueta).toBe('Junio 2025');
        expect(grupos[2].items.map((i) => i.id)).toEqual(['d']);
        expect(grupos[2].etiqueta).toBe('Sin fecha');
    });

    it('obtiene la url pública desde el bucket fotos', () => {
        mockStorageFrom.mockReturnValue({
            getPublicUrl: (ruta) => ({ data: { publicUrl: `https://cdn.test/fotos/${ruta}` } })
        });
        expect(urlPublica('historicas/01.jpg')).toBe('https://cdn.test/fotos/historicas/01.jpg');
        expect(mockStorageFrom).toHaveBeenCalledWith('fotos');
    });
});
