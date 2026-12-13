// Punto de entrada de SNos — SantiNico Operating System (Escritorio Aero).

import { setupAuth } from './lib/auth.js';
import { configurarActualizacionPWA } from './lib/pwa.js';
import { mostrarArranqueSNos } from './escritorio/arranque.js';
import { montarEscritorio } from './escritorio/escritorio.js';

async function iniciar() {
    configurarActualizacionPWA();

    const raiz = document.getElementById('app');
    if (!raiz) return;

    // Monta el escritorio primero (siempre visible debajo) y corre la pantalla de arranque SNos encima.
    montarEscritorio(raiz);
    mostrarArranqueSNos(document.body);

    await setupAuth();
}

iniciar();
