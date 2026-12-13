import { describe, expect, it } from 'vitest';
import {
    DURACION_CERO,
    FECHA_INICIO,
    estadoContador,
    partirDuracion
} from './tiempo.js';

describe('tiempo', () => {
    it('conserva la fecha de inicio del 4 de abril de 2025', () => {
        expect(FECHA_INICIO.getFullYear()).toBe(2025);
        expect(FECHA_INICIO.getMonth()).toBe(3); // abril (0-indexed)
        expect(FECHA_INICIO.getDate()).toBe(4);
    });

    it('parte una duración en meses, días, horas, minutos y segundos', () => {
        const ms = ((31 * 24 + 5) * 60 * 60 + 12 * 60 + 45) * 1000;
        expect(partirDuracion(ms)).toEqual({
            meses: 1,
            dias: 31,
            horas: 5,
            minutos: 12,
            segundos: 45
        });
    });

    it('devuelve todos ceros para 0 ms', () => {
        expect(partirDuracion(0)).toEqual({
            meses: 0,
            dias: 0,
            horas: 0,
            minutos: 0,
            segundos: 0
        });
        expect(DURACION_CERO).toEqual({
            enEspera: false,
            meses: 0,
            dias: 0,
            horas: 0,
            minutos: 0,
            segundos: 0
        });
    });

    it('calcula estado transcurrido cuando ahora es posterior a la fecha', () => {
        const desde = new Date(2025, 3, 4, 0, 0, 0);
        const ahora = new Date(2025, 3, 6, 3, 15, 20);
        expect(estadoContador(desde, ahora.getTime())).toEqual({
            enEspera: false,
            meses: 0,
            dias: 2,
            horas: 3,
            minutos: 15,
            segundos: 20
        });
    });

    it('marca enEspera cuando la fecha todavía no llegó', () => {
        const desde = new Date(2026, 1, 21, 0, 0, 0);
        const ahora = new Date(2026, 1, 19, 12, 0, 0);
        expect(estadoContador(desde, ahora.getTime())).toEqual({
            enEspera: true,
            meses: 0,
            dias: 1,
            horas: 12,
            minutos: 0,
            segundos: 0
        });
    });
});
