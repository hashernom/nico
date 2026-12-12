import { describe, expect, it } from 'vitest';
import { NOMBRES, nombreAutor } from './autores.js';

describe('nombreAutor', () => {
    it('devuelve el nombre de las dos cuentas conocidas', () => {
        for (const [uuid, nombre] of Object.entries(NOMBRES)) {
            expect(nombreAutor(uuid)).toBe(nombre);
        }
    });

    it('devuelve null para contenido migrado o autores desconocidos', () => {
        expect(nombreAutor(null)).toBeNull();
        expect(nombreAutor('otro-uuid')).toBeNull();
    });
});
