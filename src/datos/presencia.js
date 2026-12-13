// Presencia en vivo (sin DOM): usa Supabase Realtime Presence para saber
// si Santi o Nico están conectados en otra pestaña/dispositivo.

import { supabase } from '../lib/supabase.js';
import { alCambiarSesion } from '../lib/auth.js';
import { nombreAutor } from '../lib/autores.js';

const CANAL = 'jardin-presencia';

export function extraerConectados(estadoPresencia, miClave) {
    if (!estadoPresencia) return [];
    const otrasPestanias = Object.entries(estadoPresencia)
        .filter(([clave]) => clave !== miClave)
        .flatMap(([, presencias]) => presencias);

    return [...new Set(otrasPestanias.map((p) => nombreAutor(p?.uuid)).filter(Boolean))];
}

export function textoPresencia(nombres) {
    if (!nombres || nombres.length === 0) return '';
    return `${nombres.join(' y ')} está${nombres.length > 1 ? 'n' : ''} acá ahora`;
}

export function iniciarPresencia(alCambiar) {
    const clavePestania = crypto.randomUUID();
    let miUuid = null;

    const canal = supabase.channel(CANAL, {
        config: { presence: { key: clavePestania } }
    });

    function anunciarme() {
        canal.track({ uuid: miUuid });
    }

    canal
        .on('presence', { event: 'sync' }, () => {
            const conectados = extraerConectados(canal.presenceState(), clavePestania);
            alCambiar(conectados);
        })
        .subscribe((estado) => {
            if (estado === 'SUBSCRIBED') anunciarme();
        });

    const cancelarSesion = alCambiarSesion((sesion) => {
        miUuid = sesion?.user?.id ?? null;
        anunciarme();
    });

    return {
        detener() {
            cancelarSesion();
            supabase.removeChannel(canal);
        }
    };
}
