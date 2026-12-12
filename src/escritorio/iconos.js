// Íconos 3D glossy estilo Windows Vista / 7 Frutiger Aero:
// siluetas libres (sin cajas cuadradas repetitivas), reflejos especulares,
// cristal translúcido, cromo y profundidad real a 52-64px.

export const ORBE_INICIO_SVG = `
<svg viewBox="0 0 56 56" class="orbe-svg" aria-hidden="true">
  <defs>
    <radialGradient id="orbBase" cx="50%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#c9f4ff"/>
      <stop offset="22%" stop-color="#4bb8f0"/>
      <stop offset="56%" stop-color="#0d5ea8"/>
      <stop offset="84%" stop-color="#062c5c"/>
      <stop offset="100%" stop-color="#031733"/>
    </radialGradient>
    <radialGradient id="orbBottomGlow" cx="50%" cy="90%" r="48%">
      <stop offset="0%" stop-color="#66f7ff" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#19b8ff" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#19b8ff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="orbDome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="60%" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="orbRim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#eefcff"/>
      <stop offset="50%" stop-color="#5cc8f5"/>
      <stop offset="100%" stop-color="#06264a"/>
    </linearGradient>
  </defs>
  <circle cx="28" cy="28" r="25.5" fill="url(#orbBase)" stroke="url(#orbRim)" stroke-width="2"/>
  <circle cx="28" cy="28" r="24" fill="url(#orbBottomGlow)"/>
  <g transform="translate(15 15) scale(1.08)">
    <path d="M2 5.4 C5.4 3.4 8.5 3.6 11.2 5 L10.2 12 C7.5 10.7 4.7 10.6 1.2 12 Z" fill="#ff5a36" stroke="#ffd2c2" stroke-opacity="0.55" stroke-width="0.5"/>
    <path d="M13 5.6 C16 6.9 19.2 7 22.3 5.4 L21.3 12.5 C18.3 13.9 15.2 13.7 12 12.4 Z" fill="#7be02c" stroke="#e4ffba" stroke-opacity="0.55" stroke-width="0.5"/>
    <path d="M0.9 14.1 C4.3 12.6 7.3 12.7 10 14 L9 21 C6.4 19.7 3.6 19.6 0.1 21 Z" fill="#2cc2ff" stroke="#d1f5ff" stroke-opacity="0.55" stroke-width="0.5"/>
    <path d="M11.8 14.4 C14.8 15.7 18 15.8 21.1 14.2 L20.1 21.3 C17.1 22.7 14 22.5 10.9 21.2 Z" fill="#ffd23f" stroke="#fff7c2" stroke-opacity="0.55" stroke-width="0.5"/>
  </g>
  <ellipse cx="28" cy="14.5" rx="18.5" ry="10.5" fill="url(#orbDome)"/>
</svg>`;

export const ICONOS_APPS = {
    // 1. Tiempo — Reloj de arena 3D de latón pulido y cristal con arena turquesa
    tiempo: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <linearGradient id="tmGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#8a5a14"/>
      <stop offset="28%" stop-color="#ffe79e"/>
      <stop offset="52%" stop-color="#d99a2b"/>
      <stop offset="80%" stop-color="#fff0b8"/>
      <stop offset="100%" stop-color="#6e430b"/>
    </linearGradient>
    <linearGradient id="tmGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
      <stop offset="40%" stop-color="#b8f2ff" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.45"/>
    </linearGradient>
    <linearGradient id="tmSand" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7ef9ff"/>
      <stop offset="55%" stop-color="#0ea5e9"/>
      <stop offset="100%" stop-color="#0369a1"/>
    </linearGradient>
  </defs>
  <!-- Pilares de latón -->
  <rect x="17" y="12" width="3.5" height="40" rx="1.6" fill="url(#tmGold)"/>
  <rect x="43.5" y="12" width="3.5" height="40" rx="1.6" fill="url(#tmGold)"/>
  <!-- Bulbo de cristal -->
  <path d="M21 12 C21 25 29.5 29 32 32 C34.5 29 43 25 43 12 Z" fill="url(#tmGlass)" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.3"/>
  <path d="M21 52 C21 39 29.5 35 32 32 C34.5 35 43 39 43 52 Z" fill="url(#tmGlass)" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.3"/>
  <!-- Arena cristalina -->
  <path d="M25.5 22 Q32 25 38.5 22 C37 26.5 34 29 32 31 C30 29 27 26.5 25.5 22 Z" fill="url(#tmSand)"/>
  <path d="M23.5 50.5 L40.5 50.5 C38.5 45.5 34.8 42.5 32 41 C29.2 42.5 25.5 45.5 23.5 50.5 Z" fill="url(#tmSand)"/>
  <line x1="32" y1="32" x2="32" y2="42" stroke="#7ef9ff" stroke-width="1.4" stroke-dasharray="2 2"/>
  <!-- Reflejo especular del cristal -->
  <path d="M24 14 C24 21 27 25 29.5 28" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-opacity="0.85"/>
  <path d="M24.5 49 C25 43 27.5 39 29.5 36.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.72"/>
  <!-- Tapas superior e inferior de latón -->
  <rect x="13" y="7" width="38" height="6.5" rx="3.2" fill="url(#tmGold)" stroke="#fff6d6" stroke-opacity="0.7" stroke-width="0.9"/>
  <rect x="13" y="50.5" width="38" height="6.5" rx="3.2" fill="url(#tmGold)" stroke="#fff6d6" stroke-opacity="0.7" stroke-width="0.9"/>
</svg>`,

    // 2. Galería — Marco de fotos glossy estilo Windows 7 Photo Gallery + badge play cristal
    galeria: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <linearGradient id="galSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0284c7"/>
      <stop offset="65%" stop-color="#7dd3fc"/>
      <stop offset="100%" stop-color="#e0f7ff"/>
    </linearGradient>
    <linearGradient id="galHill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#86ef45"/>
      <stop offset="100%" stop-color="#15803d"/>
    </linearGradient>
    <linearGradient id="galGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.78"/>
      <stop offset="48%" stop-color="#ffffff" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="galOrb" cx="38%" cy="28%" r="68%">
      <stop offset="0%" stop-color="#b8f5ff"/>
      <stop offset="45%" stop-color="#0ea5e9"/>
      <stop offset="100%" stop-color="#07437a"/>
    </radialGradient>
  </defs>
  <!-- Foto trasera inclinada -->
  <g transform="rotate(-8 32 32)">
    <rect x="11" y="13" width="40" height="36" rx="4" fill="#e2f2fc" stroke="#ffffff" stroke-width="1.4"/>
    <rect x="14.5" y="16.5" width="33" height="24" rx="2" fill="#93c5fd"/>
  </g>
  <!-- Foto frontal glossy -->
  <g transform="rotate(4 33 34)">
    <rect x="11" y="14" width="42" height="38" rx="4.5" fill="#ffffff" stroke="#cfe9fa" stroke-width="1.2"/>
    <rect x="15" y="18" width="34" height="25" rx="2" fill="url(#galSky)"/>
    <circle cx="24" cy="25" r="3.4" fill="#fef08a"/>
    <path d="M15 43 Q25 32 34 38 T49 34 L49 43 Z" fill="url(#galHill)"/>
    <path d="M15 18 L49 18 L49 27 Q32 33 15 28 Z" fill="url(#galGlass)"/>
  </g>
  <!-- Orbe cristalino de video -->
  <circle cx="48" cy="46" r="10" fill="url(#galOrb)" stroke="#ffffff" stroke-width="1.6"/>
  <path d="M45.5 41.8 L52.5 46 L45.5 50.2 Z" fill="#ffffff"/>
  <ellipse cx="48" cy="40.5" rx="6.5" ry="3.2" fill="#ffffff" fill-opacity="0.45"/>
</svg>`,

    // 3. Jardín — Flor 3D Frutiger Aero con gotas de rocío cristalinas
    jardin: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <radialGradient id="jarPetalo" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#ffd1e6"/>
      <stop offset="100%" stop-color="#f472b6"/>
    </radialGradient>
    <radialGradient id="jarCentro" cx="36%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#fff7b2"/>
      <stop offset="55%" stop-color="#facc15"/>
      <stop offset="100%" stop-color="#d97706"/>
    </radialGradient>
    <linearGradient id="jarHoja" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#bef264"/>
      <stop offset="55%" stop-color="#22c55e"/>
      <stop offset="100%" stop-color="#14532d"/>
    </linearGradient>
  </defs>
  <!-- Hojas brillantes -->
  <path d="M31 44 C17 44 10 38 11 31 C20 30 27 35 31 43 Z" fill="url(#jarHoja)" stroke="#eaffd0" stroke-opacity="0.7" stroke-width="1"/>
  <path d="M33 46 C47 45 54 39 53 32 C44 31 37 36 33 44 Z" fill="url(#jarHoja)" stroke="#eaffd0" stroke-opacity="0.7" stroke-width="1"/>
  <path d="M32 34 V56" stroke="#16a34a" stroke-width="3.6" stroke-linecap="round"/>
  <!-- 5 pétalos 3D -->
  <circle cx="32" cy="17" r="10" fill="url(#jarPetalo)" stroke="#ffffff" stroke-width="1.1"/>
  <circle cx="20.5" cy="25.5" r="10" fill="url(#jarPetalo)" stroke="#ffffff" stroke-width="1.1"/>
  <circle cx="43.5" cy="25.5" r="10" fill="url(#jarPetalo)" stroke="#ffffff" stroke-width="1.1"/>
  <circle cx="24.8" cy="38" r="10" fill="url(#jarPetalo)" stroke="#ffffff" stroke-width="1.1"/>
  <circle cx="39.2" cy="38" r="10" fill="url(#jarPetalo)" stroke="#ffffff" stroke-width="1.1"/>
  <!-- Centro solar -->
  <circle cx="32" cy="28" r="8.2" fill="url(#jarCentro)" stroke="#fffbeb" stroke-width="1.3"/>
  <ellipse cx="30" cy="24.8" rx="4.2" ry="2.2" fill="#ffffff" fill-opacity="0.65"/>
  <!-- Gota de agua Frutiger Aero -->
  <circle cx="46" cy="22" r="3.2" fill="#e0faff" fill-opacity="0.85" stroke="#ffffff" stroke-width="0.9"/>
  <circle cx="45" cy="21" r="1" fill="#ffffff"/>
</svg>`,

    // 4. Eventos — Calendario 3D glossy Vista con cabecera rubí y estrella dorada
    eventos: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <linearGradient id="evTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ff9b9b"/>
      <stop offset="46%" stop-color="#dc2626"/>
      <stop offset="52%" stop-color="#b91c1c"/>
      <stop offset="100%" stop-color="#991b1b"/>
    </linearGradient>
    <linearGradient id="evPage" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="82%" stop-color="#edf7ff"/>
      <stop offset="100%" stop-color="#cbe2f5"/>
    </linearGradient>
    <linearGradient id="evStar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="55%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#b45309"/>
    </linearGradient>
  </defs>
  <g transform="rotate(-3 32 34)">
    <rect x="11" y="13" width="42" height="42" rx="7" fill="url(#evPage)" stroke="#ffffff" stroke-width="1.5"/>
    <path d="M11 20 C11 16 14 13 18 13 H46 C50 13 53 16 53 20 V26 H11 Z" fill="url(#evTop)"/>
    <!-- Anillos cromados -->
    <rect x="20" y="7.5" width="5" height="11" rx="2.5" fill="#e2e8f0" stroke="#64748b" stroke-width="0.9"/>
    <rect x="39" y="7.5" width="5" height="11" rx="2.5" fill="#e2e8f0" stroke="#64748b" stroke-width="0.9"/>
    <!-- Estrella 3D -->
    <path d="M32 30 L35 36.4 L42 37.2 L36.8 41.8 L38.2 48.6 L32 45.2 L25.8 48.6 L27.2 41.8 L22 37.2 L29 36.4 Z" fill="url(#evStar)" stroke="#fff7cc" stroke-width="1"/>
  </g>
</svg>`,

    // 5. To-Do — Portapapeles de cristal aqua con check esmeralda 3D
    todos: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <linearGradient id="tdBoard" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7ef2ff"/>
      <stop offset="50%" stop-color="#0ea5e9"/>
      <stop offset="100%" stop-color="#075985"/>
    </linearGradient>
    <linearGradient id="tdCheck" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#d9ff8c"/>
      <stop offset="48%" stop-color="#22c55e"/>
      <stop offset="100%" stop-color="#15803d"/>
    </linearGradient>
  </defs>
  <rect x="13" y="11" width="38" height="46" rx="7" fill="url(#tdBoard)" stroke="#ffffff" stroke-opacity="0.88" stroke-width="1.5"/>
  <rect x="17.5" y="16" width="29" height="36" rx="3" fill="#ffffff"/>
  <!-- Clip metálico -->
  <rect x="23" y="7" width="18" height="8" rx="3.5" fill="#e2e8f0" stroke="#64748b" stroke-width="1"/>
  <rect x="26" y="9" width="12" height="2.4" rx="1.2" fill="#ffffff"/>
  <!-- Líneas de lista -->
  <line x1="22" y1="25" x2="41" y2="25" stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="22" y1="33" x2="38" y2="33" stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round"/>
  <line x1="22" y1="41" x2="34" y2="41" stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round"/>
  <!-- Check cristal esmeralda flotante -->
  <circle cx="44" cy="44" r="12" fill="url(#tdCheck)" stroke="#ffffff" stroke-width="1.8"/>
  <path d="M38.5 44.2 L42.3 48 L49.8 39.8" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,

    // 6. Cartas — Sobre crema inclinado con sello de lacre rubí 3D (Windows Mail Aero)
    cartas: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <linearGradient id="ctEnv" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="65%" stop-color="#fff3e0"/>
      <stop offset="100%" stop-color="#ebd5b7"/>
    </linearGradient>
    <radialGradient id="ctSeal" cx="35%" cy="28%" r="70%">
      <stop offset="0%" stop-color="#ffb3c1"/>
      <stop offset="45%" stop-color="#e11d48"/>
      <stop offset="100%" stop-color="#881337"/>
    </radialGradient>
  </defs>
  <g transform="rotate(-6 32 33)">
    <rect x="8" y="16" width="48" height="33" rx="5" fill="url(#ctEnv)" stroke="#ffffff" stroke-width="1.5"/>
    <path d="M9 47 L26 32 M55 47 L38 32" stroke="#d9bc97" stroke-width="1.6"/>
    <path d="M9.5 17.5 L32 35.5 L54.5 17.5" fill="#fffaf2" stroke="#e5caa6" stroke-width="1.6" stroke-linejoin="round"/>
    <!-- Sello rubí glossy -->
    <circle cx="32" cy="35" r="8.2" fill="url(#ctSeal)" stroke="#ffe4e6" stroke-width="1.4"/>
    <path d="M29.2 34.4 C29.2 32.3 32 32 32 34 C32 32 34.8 32.3 34.8 34.4 C34.8 36.6 32 38.2 32 38.2 C32 38.2 29.2 36.6 29.2 34.4 Z" fill="#fff1f2"/>
  </g>
</svg>`,

    // 7. Música — Orbe de cristal zafiro estilo Windows Media Player 11 / Aero
    musica: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <radialGradient id="muOrb" cx="46%" cy="24%" r="74%">
      <stop offset="0%" stop-color="#d4f9ff"/>
      <stop offset="28%" stop-color="#38bdf8"/>
      <stop offset="65%" stop-color="#1d4ed8"/>
      <stop offset="100%" stop-color="#0b1f5c"/>
    </radialGradient>
    <linearGradient id="muGloss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
      <stop offset="65%" stop-color="#ffffff" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="24" fill="url(#muOrb)" stroke="#e0f7ff" stroke-width="2"/>
  <circle cx="32" cy="32" r="20.5" fill="none" stroke="#7ef9ff" stroke-opacity="0.45" stroke-width="1.2"/>
  <!-- Nota cromada -->
  <path d="M27 42 V22 L43 18.5 V38" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="23.5" cy="42.5" rx="5.2" ry="3.8" fill="#ffffff"/>
  <ellipse cx="39.5" cy="38.8" rx="5.2" ry="3.8" fill="#ffffff"/>
  <!-- Domo especular -->
  <ellipse cx="32" cy="18.5" rx="17" ry="9.5" fill="url(#muGloss)"/>
</svg>`,

    // 8. Pelis — Claqueta 3D glossy estilo Windows Media Center
    pelis: `
<svg viewBox="0 0 64 64" class="app-icono-svg" aria-hidden="true">
  <defs>
    <linearGradient id="plBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3f3f46"/>
      <stop offset="45%" stop-color="#18181b"/>
      <stop offset="100%" stop-color="#09090b"/>
    </linearGradient>
    <linearGradient id="plRed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ff8585"/>
      <stop offset="50%" stop-color="#dc2626"/>
      <stop offset="100%" stop-color="#7f1d1d"/>
    </linearGradient>
  </defs>
  <!-- Parte superior abierta -->
  <g transform="rotate(-14 14 23)">
    <rect x="11" y="14" width="42" height="9" rx="2.5" fill="#ffffff" stroke="#e4e4e7" stroke-width="1"/>
    <path d="M16 14 L22 23 H28 L22 14 Z M30 14 L36 23 H42 L36 14 Z M44 14 L50 23 H53 V14 Z" fill="url(#plRed)"/>
  </g>
  <!-- Cuerpo glossy -->
  <rect x="11" y="24" width="42" height="29" rx="5" fill="url(#plBody)" stroke="#f4f4f5" stroke-opacity="0.82" stroke-width="1.4"/>
  <path d="M12 25 H52 V34 Q32 40 12 34 Z" fill="#ffffff" fill-opacity="0.16"/>
  <!-- Play cristalino -->
  <circle cx="32" cy="39" r="9.5" fill="url(#plRed)" stroke="#fecaca" stroke-width="1.3"/>
  <path d="M29.5 34.8 L37 39 L29.5 43.2 Z" fill="#ffffff"/>
</svg>`
};
