# DESIGN.md — SNos (SantiNico Operating System)

Sistema de diseño real construido para la antología personal de Santiago y Nicole (`rework-escritorio`).

## 1. Arquitectura visual general

**SNos** es un escritorio web **Frutiger Aero / Windows Vista–7** mobile-first (`320–430px` expansible a desktop), **solo modo claro**, instalable como PWA, que envuelve **8 aplicaciones** en ventanas Aero Glass donde cada app abre su propio mundo estético.

- **Pantalla de arranque (`src/escritorio/arranque.js`)**: inspirada en Windows 7 sobre fondo oscuro con aura magenta/rosa, 4 orbes que convergen hacia el emblema rosado **SN** (`SNos — SantiNico Operating System`) y barra de progreso líquida rosada (4 s, saltable al clic o `Escape`).
- **Fondo del escritorio (`src/escritorio/fondo.js`)**: wallpapers Frutiger Aero 2008 dedicados (`public/img/aero-wallpaper-mobile.webp` y `public/img/aero-wallpaper-desktop.webp`) con burbujas flotantes suaves.
- **Disposición del escritorio (`src/escritorio/escritorio.css`)**:
  - **Izquierda**: íconos de las 8 apps en flujo vertical (`grid-auto-flow: column`) llenando de arriba hasta el fondo antes de pasar a la siguiente columna (`60px` en mobile, `62px` en desktop), con insignia roja de novedades en tiempo real.
  - **Derecha (Sidebar Vista)**: widgets apilados verticalmente:
    1. **Acuario ASCII (`acuario.sn`)**: pecera estilo `asciiquarium` dentro de vidrio Frutiger Aero con Santi (`><(((°>` dorado) y Nico (`<º)))><` rosado), olas, algas, burbujas y reacción interactiva al tocar el vidrio.
    2. **Marco "Recuerdo al azar"**: estilo *Windows Vista Photo Slideshow* con remaches metálicos, reflejo diagonal, rotación automática/manual (`↻`) y acceso directo a Galería.
    3. **Badges condicionales**: Presencia en vivo (`Realtime Presence`) y aviso offline (PWA).
- **Barra de tareas (`src/escritorio/barra.js`)**:
  - Orbe de Inicio con logo rosado **SN** → Menú Inicio Vista/7 de dos columnas.
  - Chip de ventana activa + acceso rápido a sesión.
  - **Reloj/Fecha interactivo** → despliega el **Flyout de Calendario Windows 7 Aero Glass** con los días marcados por **Eventos/Hitos** (ámbar), **Cartas** (rosa) y **Galería** (celeste), navegación por mes, salto entre recuerdos y acceso directo a cada app.
  - Franja derecha *Mostrar escritorio*.

## 2. Mundos visuales de las 8 apps

| App | Mundo visual | Tipografía / paleta clave | Detalles clave |
|---|---|---|---|
| **Tiempo** | Harry Potter — Gran Comedor nocturno | Cinzel / EB Garamond, oro `#e6c26e`, pergamino `#f4e7c5`, noche `#0d1324` | Velas flotantes en márgenes seguros, cielo estrellado y pergamino con sello de lacre `S·N`. |
| **Galería** | Harry Potter — Galería de retratos | Marcos de pan de oro, placas de roble, fondo piedra oscura | Orden por defecto más nuevas primero; barra inmediata para tomar foto, grabar video o subir archivo con preview; visor con marco dorado. |
| **Cartas** | Toggle **Harry Potter** ↔ **Windows Mail** | Pergamino + lacre vs. Windows Mail Vista/7 | En HP: sobres físicos en 2 columnas (al abrir, la hoja ocupa el ancho completo). En Windows: bandeja de correos clásica. |
| **Jardín** | Pradera botánica vista desde arriba | Textura de pasto, tréboles, camino de grava con lajas | Scroll horizontal cronológico; cada recuerdo florece en una flor vista desde arriba con doble corona de pétalos y abre el visor. |
| **Eventos** | Stardew Valley — Tablón Pelican Town | `Pixelify Sans`, madera `#8b5a2b`, pergamino cálido | Tablón pixel art con Junimos y sendero cronológico. |
| **To-Do** | Stardew Valley — Diario de Misiones | `Pixelify Sans`, madera + papel de misión | Lista compartida en tiempo real con estado de progreso. |
| **Música** | Toggle **WMP 11** ↔ **Y2K Glam ✦** | Azul metálico WMP vs. Burn Book cromado + fucsia `#ff4da6` | Dos estructuras distintas (no recolor): reproductor WMP 11 clásico vs. reproductor portátil cromado con pedrería, CD holográfico giratorio `SN` y collage *The Burn Tracklist*. |
| **Pelis** | Netflix retro (época sobre rojo / DVD Queue) | `Bebas Neue`, rojo `#b9090b`, sobre crema | Búsqueda vía proxy `/api/pelis` (TMDB) + cola compartida en Supabase (`movies`). |

## 3. Principios de ingeniería y accesibilidad

- **Sin estado oculto dependiente de `requestAnimationFrame`**: todo elemento importante es visible en reposo; las animaciones son CSS o intervalos pausables con `prefers-reduced-motion: reduce`.
- **Teclado y foco**: `:focus-visible` de alto contraste, `Escape` cierra en orden de prioridad (visor/modal → calendario/menú inicio → ventana activa) sin cerrar dos capas a la vez.
- **PWA siempre actualizada (`src/lib/pwa.js`)**: `skipWaiting` + `clientsClaim` + `registration.update()` al abrir, al volver a foco, al reconectar y cada 10 min, con headers `no-cache` en `netlify.toml` para `/sw.js`, `/registerSW.js` y `/manifest.webmanifest`.
