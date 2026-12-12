import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

// Ícono Frutiger Aero de la PWA SNos (esfera cristalina con monograma SN cromado).
const SVG_ICONO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e34d9b"/>
      <stop offset="55%" stop-color="#ff8cc8"/>
      <stop offset="100%" stop-color="#7a0e49"/>
    </linearGradient>
    <radialGradient id="orb" cx="48%" cy="26%" r="74%">
      <stop offset="0%" stop-color="#fff0f7"/>
      <stop offset="22%" stop-color="#ff8cc8"/>
      <stop offset="56%" stop-color="#d92b82"/>
      <stop offset="86%" stop-color="#7a0e49"/>
      <stop offset="100%" stop-color="#3d0524"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="88%" r="48%">
      <stop offset="0%" stop-color="#ffc2e4" stop-opacity="0.95"/>
      <stop offset="56%" stop-color="#ff6bb8" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#ff6bb8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="50%" stop-color="#ff9ed2" stop-opacity="0.86"/>
      <stop offset="100%" stop-color="#ffd1eb" stop-opacity="0.9"/>
    </linearGradient>
    <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="50%" stop-color="#fff0f8"/>
      <stop offset="55%" stop-color="#f7bddb"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
    <linearGradient id="dome" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
      <stop offset="60%" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#sky)"/>
  <ellipse cx="256" cy="256" rx="224" ry="90" transform="rotate(-24 256 256)" fill="none" stroke="url(#ring)" stroke-width="9" stroke-opacity="0.78"/>
  <circle cx="256" cy="256" r="180" fill="url(#orb)" stroke="#e6fbff" stroke-opacity="0.88" stroke-width="9"/>
  <circle cx="256" cy="256" r="172" fill="url(#glow)"/>
  <g fill="none" stroke="url(#chrome)" stroke-width="28" stroke-linecap="round" stroke-linejoin="round">
    <path d="M218 188 C174 180 148 202 152 228 C156 254 218 254 222 284 C226 314 192 334 148 322"/>
    <path d="M266 326 V188 L352 326 V188"/>
  </g>
  <ellipse cx="256" cy="154" rx="124" ry="64" fill="url(#dome)"/>
</svg>`;

const buffer = Buffer.from(SVG_ICONO, 'utf8');

await writeFile('public/favicon.svg', SVG_ICONO);
await sharp(buffer).resize(192, 192).png().toFile('public/pwa-192x192.png');
await sharp(buffer).resize(512, 512).png().toFile('public/pwa-512x512.png');
await sharp(buffer).resize(180, 180).png().toFile('public/apple-touch-icon.png');

console.log('Íconos PWA SNos generados en public/');
