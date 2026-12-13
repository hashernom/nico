// Pantalla de arranque de SNos ("SantiNico Operating System"), inspirada en el
// boot screen de Windows 7: 4 esferas de luz convergen hacia el emblema
// cristalino SN con reflejos especulares, barra líquida Vista/7 y transición
// suave hacia el Escritorio Aero.
//
// El escritorio ya está montado y visible debajo: la pantalla de arranque nunca
// bloquea ni depende de requestAnimationFrame para desaparecer.

const DURACION_MS = 4000;
const DURACION_REDUCIDA_MS = 450;

export function mostrarArranqueSNos(contenedor = document.body) {
    const reducir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const duracion = reducir ? DURACION_REDUCIDA_MS : DURACION_MS;

    const capa = document.createElement('div');
    capa.className = 'snos-boot';
    capa.setAttribute('role', 'status');
    capa.setAttribute('aria-live', 'polite');
    capa.setAttribute('aria-label', 'Iniciando SantiNico Operating System');

    capa.innerHTML = `
      <div class="snos-boot-aurora" aria-hidden="true"></div>
      <div class="snos-boot-centro">
        <div class="snos-logo-escena" aria-hidden="true">
          <div class="snos-orbe-luz snos-orbe--1"></div>
          <div class="snos-orbe-luz snos-orbe--2"></div>
          <div class="snos-orbe-luz snos-orbe--3"></div>
          <div class="snos-orbe-luz snos-orbe--4"></div>

          <!-- Emblema SN cristalino original (Frutiger Aero 2008) -->
          <svg class="snos-emblema-svg" viewBox="0 0 120 120" width="112" height="112">
            <defs>
              <radialGradient id="snEsfera" cx="48%" cy="26%" r="74%">
                <stop offset="0%" stop-color="#fff0f7"/>
                <stop offset="22%" stop-color="#ff8cc8"/>
                <stop offset="56%" stop-color="#d92b82"/>
                <stop offset="86%" stop-color="#7a0e49"/>
                <stop offset="100%" stop-color="#3d0524"/>
              </radialGradient>
              <radialGradient id="snCaustica" cx="50%" cy="88%" r="48%">
                <stop offset="0%" stop-color="#ffc2e4" stop-opacity="0.95"/>
                <stop offset="52%" stop-color="#ff6bb8" stop-opacity="0.38"/>
                <stop offset="100%" stop-color="#ff6bb8" stop-opacity="0"/>
              </radialGradient>
              <linearGradient id="snAnillo" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
                <stop offset="48%" stop-color="#ff9ed2" stop-opacity="0.86"/>
                <stop offset="100%" stop-color="#ffd1eb" stop-opacity="0.9"/>
              </linearGradient>
              <linearGradient id="snCromo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="48%" stop-color="#fff0f8"/>
                <stop offset="54%" stop-color="#f7bddb"/>
                <stop offset="100%" stop-color="#ffffff"/>
              </linearGradient>
              <linearGradient id="snDomo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
                <stop offset="58%" stop-color="#ffffff" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
              </linearGradient>
            </defs>

            <!-- Anillo orbital luminoso -->
            <ellipse cx="60" cy="60" rx="54" ry="22" transform="rotate(-24 60 60)" fill="none" stroke="url(#snAnillo)" stroke-width="2.2" stroke-opacity="0.72"/>

            <!-- Esfera de cristal central -->
            <circle cx="60" cy="60" r="42" fill="url(#snEsfera)" stroke="#dcf8ff" stroke-opacity="0.85" stroke-width="2"/>
            <circle cx="60" cy="60" r="40" fill="url(#snCaustica)"/>

            <!-- Monograma SN esculpido en cromo-cristal -->
            <g fill="none" stroke="url(#snCromo)" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round">
              <!-- S fluida -->
              <path d="M51 44 C41 42 35 47 36 53 C37 59 51 59 52 66 C53 73 45 78 35 75"/>
              <!-- N conectada con trazo elegante -->
              <path d="M62 76 V44 L82 76 V44"/>
            </g>

            <!-- Destello de estrella Aero -->
            <path d="M88 31 L90 36 L95 38 L90 40 L88 45 L86 40 L81 38 L86 36 Z" fill="#ffffff"/>

            <!-- Domo especular superior -->
            <ellipse cx="60" cy="36" rx="29" ry="15" fill="url(#snDomo)"/>
          </svg>
        </div>

        <div class="snos-marca">
          <h1 class="snos-nombre">SN<span>os</span></h1>
          <p class="snos-subtitulo">SantiNico Operating System</p>
        </div>

        <div class="snos-progreso-wrap" aria-hidden="true">
          <div class="snos-progreso-pista">
            <div class="snos-progreso-pulso"></div>
          </div>
          <span class="snos-estado-txt">Iniciando SNos…</span>
        </div>
      </div>

      <footer class="snos-boot-pie">
        <span>SantiNico Operating System · Edición Frutiger Aero</span>
      </footer>
    `;

    contenedor.appendChild(capa);

    let cerrada = false;
    function cerrar() {
        if (cerrada) return;
        cerrada = true;
        capa.classList.add('saliendo');
        setTimeout(() => {
            capa.remove();
        }, reducir ? 120 : 520);
    }

    // Tocar la pantalla permite entrar directo si alguien tiene apuro.
    capa.addEventListener('click', cerrar);
    setTimeout(cerrar, duracion);
}
