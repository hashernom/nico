import { describe, expect, it } from 'vitest';
import { elegirSiguienteFoto, etiquetaRecuerdo, filtrarFotosParaMarco } from './marco.js';

describe('marco — selección de recuerdos para el gadget Vista', () => {
    it('filtra videos y elementos sin storage_path', () => {
        const items = [
            { id: '1', storage_path: 'a.jpg', caption: 'Playa' },
            { id: '2', storage_path: 'clip.mp4', caption: 'Video' },
            { id: '3', storage_path: 'b.webp', caption: 'Cena' },
            { id: '4', storage_path: '' },
            null
        ];

        const filtradas = filtrarFotosParaMarco(items);
        expect(filtradas.map((f) => f.id)).toEqual(['1', '3']);
    });

    it('evita repetir la foto actual cuando hay más de una', () => {
        const fotos = [
            { id: 'a', storage_path: '1.jpg' },
            { id: 'b', storage_path: '2.jpg' },
            { id: 'c', storage_path: '3.jpg' }
        ];

        const elegida = elegirSiguienteFoto(fotos, 'a', () => 0);
        expect(elegida.id).toBe('b');
    });

    it('devuelve la única foto disponible si solo hay una', () => {
        const fotos = [{ id: 'unica', storage_path: '1.jpg' }];
        expect(elegirSiguienteFoto(fotos, 'unica')?.id).toBe('unica');
    });

    it('devuelve null si no hay fotos', () => {
        expect(elegirSiguienteFoto([])).toBeNull();
    });

    it('formatea la etiqueta usando caption o fecha si no hay caption', () => {
        expect(etiquetaRecuerdo({ caption: '  Café en la tarde  ' })).toBe('Café en la tarde');
        expect(etiquetaRecuerdo({ caption: '', taken_on: '2025-07-14' })).toBe('14 jul 2025');
        expect(etiquetaRecuerdo({ caption: '' })).toBe('Nuestro recuerdo');
    });
});
