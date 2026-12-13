import { describe, expect, it, vi } from 'vitest';

const { onMock, subscribeMock, channelMock } = vi.hoisted(() => {
    let callbackCambio = null;
    const subscribeMock = vi.fn(() => canalFake);
    const onMock = vi.fn((_ev, _cfg, cb) => {
        callbackCambio = cb;
        return canalFake;
    });
    const canalFake = {
        on: onMock,
        subscribe: subscribeMock,
        disparar: () => callbackCambio?.()
    };
    const channelMock = vi.fn(() => canalFake);
    return { onMock, subscribeMock, channelMock };
});

vi.mock('./supabase.js', () => ({
    supabase: { channel: channelMock }
}));

import { suscribirEnVivo } from './vivo.js';

describe('suscribirEnVivo — multiplexación de canales por tabla', () => {
    it('reutiliza el mismo canal sin llamar .on() tras .subscribe() y notifica a todos los listeners', () => {
        const cb1 = vi.fn();
        const cb2 = vi.fn();

        const canal1 = suscribirEnVivo('photos', cb1);
        const canal2 = suscribirEnVivo('photos', cb2);

        expect(canal1).toBe(canal2);
        expect(channelMock).toHaveBeenCalledTimes(1);
        expect(onMock).toHaveBeenCalledTimes(1);
        expect(subscribeMock).toHaveBeenCalledTimes(1);

        canal1.disparar();
        expect(cb1).toHaveBeenCalledTimes(1);
        expect(cb2).toHaveBeenCalledTimes(1);
    });
});
