import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

// Ícono Frutiger Aero de la PWA (orbe luminoso sobre fondo cielo-zafiro,
// pensado tanto para ícono estándar como maskable en Android/iOS).
const SVG_ICONO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b77c5"/>
      <stop offset="55%" stop-color="#22b4f2"/>
      <stop offset="100%" stop-color="#084c8d"/>
    </linearGradient>
    <radialGradient id="orb" cx="50%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#d2f7ff"/>
      <stop offset="22%" stop-color="#4dc2f7"/>
      <stop offset="58%" stop-color="#0d5ea8"/>
      <stop offset="86%" stop-color="#062c5c"/>
      <stop offset="100%" stop-color="#031733"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="88%" r="48%">
      <stop offset="0%" stop-color="#7ef9ff" stop-opacity="0.95"/>
      <stop offset="60%" stop-color="#22c1ff" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#22c1ff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="dome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="62%" stop-color="#ffffff" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#sky)"/>
  <circle cx="256" cy="256" r="196" fill="url(#orb)" stroke="#e6fbff" stroke-opacity="0.88" stroke-width="10"/>
  <circle cx="256" cy="256" r="188" fill="url(#glow)"/>
  <g transform="translate(152 152) scale(8.8)">
    <path d="M2 5.4 C5.4 3.4 8.5 3.6 11.2 5 L10.2 12 C7.5 10.7 4.7 10.6 1.2 12 Z" fill="#ff5a36"/>
    <path d="M13 5.6 C16 6.9 19.2 7 22.3 5.4 L21.3 12.5 C18.3 13.9 15.2 13.7 12 12.4 Z" fill="#7be02c"/>
    <path d="M0.9 14.1 C4.3 12.6 7.3 12.7 10 14 L9 21 C6.4 19.7 3.6 19.6 0.1 21 Z" fill="#2cc2ff"/>
    <path d="M11.8 14.4 C14.8 15.7 18 15.8 21.1 14.2 L20.1 21.3 C17.1 22.7 14 22.5 10.9 21.2 Z" fill="#ffd23f"/>
  </g>
  <ellipse cx="256" cy="150" rx="142" ry="78" fill="url(#dome)"/>
</svg>`;

const buffer = Buffer.from(SVG_ICONO, 'utf8');

await writeFile('public/favicon.svg', SVG_ICONO);
await sharp(buffer).resize(192, 192).png().toFile('public/pwa-192x192.png');
await sharp(buffer).resize(512, 512).png().toFile('public/pwa-512x512.png');
await sharp(buffer).resize(180, 180).png().toFile('public/apple-touch-icon.png');

console.log('Íconos PWA generados en public/');
