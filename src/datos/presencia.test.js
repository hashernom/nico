import { describe, expect, it } from 'vitest';
import { extraerConectados, textoPresencia } from './presencia.js';

const SANTI = 'fd0f3964-19c5-4092-89c2-5ab1a4de5330';
const NICO = '4f5227e5-d156-486a-be0e-97fe2e3e416b';

describe('presencia', () => {
    it('filtra la propia pestaña, ignora anónimos y deduplica múltiples pestañas', () => {
        const estado = {
            'mi-tab': [{ uuid: SANTI }],
            'tab-nico-1': [{ uuid: NICO }],
            'tab-nico-2': [{ uuid: NICO }],
            'tab-anon': [{ uuid: null }],
            'tab-desconocido': [{ uuid: '00000000-0000-0000-0000-000000000000' }]
        };

        expect(extraerConectados(estado, 'mi-tab')).toEqual(['Nico']);
    });

    it('devuelve lista vacía si no hay nadie conocido conectado', () => {
        expect(extraerConectados({ 'mi-tab': [{ uuid: SANTI }] }, 'mi-tab')).toEqual([]);
        expect(extraerConectados({}, 'mi-tab')).toEqual([]);
    });

    it('formatea el texto en singular y plural', () => {
        expect(textoPresencia([])).toBe('');
        expect(textoPresencia(['Nico'])).toBe('Nico está acá ahora');
        expect(textoPresencia(['Santi', 'Nico'])).toBe('Santi y Nico están acá ahora');
    });
});
