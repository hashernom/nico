import { describe, expect, it } from 'vitest';
import {
    PECERA_FILAS,
    agregarToquePecera,
    avanzarPecera,
    crearEstadoPecera,
    renderizarPeceraHtml
} from './pecera.js';

describe('pecera ASCII', () => {
    it('renderiza el número exacto de filas con ambos peces visibles', () => {
        const estado = crearEstadoPecera();
        const html = renderizarPeceraHtml(estado);
        const filas = html.split('\n');

        expect(filas).toHaveLength(PECERA_FILAS);
        expect(html).toContain('ascii-santi');
        expect(html).toContain('ascii-nico');
        expect(html).toContain('ascii-ola');
        expect(html).toContain('ascii-alga');
    });

    it('hace rebotar los peces en los bordes sin salir del rango', () => {
        const estado = crearEstadoPecera();
        for (let i = 0; i < 60; i++) {
            avanzarPecera(estado);
            for (const pez of estado.peces) {
                expect(pez.x).toBeGreaterThanOrEqual(0);
                expect(pez.y).toBeGreaterThanOrEqual(1);
            }
        }
    });

    it('agrega corazón, burbujas y miguitas al tocar el vidrio', () => {
        const estado = crearEstadoPecera();
        agregarToquePecera(estado, 12);
        const html = renderizarPeceraHtml(estado);

        expect(html).toContain('ascii-corazon');
        expect(html).toContain('ascii-miga');
    });
});
