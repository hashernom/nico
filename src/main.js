// Punto de entrada del rework "Escritorio Aero" (ver docs/rework-escritorio.md).

import { setupAuth } from './lib/auth.js';
import { montarEscritorio } from './escritorio/escritorio.js';

async function iniciar() {
    const raiz = document.getElementById('app');
    if (!raiz) return;

    montarEscritorio(raiz);
    await setupAuth();
}

iniciar();
