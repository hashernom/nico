# Rework "Escritorio Aero" (rama `rework-escritorio`)

> Decisiones tomadas con Santiago el 12 de diciembre de 2026, antes de escribir código.
> Esta rama sale de `harry-potter` (la que Netlify publica en producción hoy) y **reemplaza
> todo el front**. Si sos un agente que recién llega, leé esto entero antes de tocar nada:
> son decisiones ya tomadas, no sugerencias.

## Qué es

Un rework total del frontend: se tira el jardín HP/Stardew y se parte de cero. La home pasa a
ser **un escritorio de PC estilo Frutiger Aero / Windows 7** (cristal líquido, cielo, agua,
burbujas, verde brillante), pensado **para el celular**: el escritorio *es* la pantalla del
teléfono. Cada sección del sitio es una **app** del escritorio. Cada app tiene su propio mundo
visual (el contraste entre apps es deliberado).

- **Mobile first.** Se diseña a 360–430 px y después se expande. En pantallas anchas el
  escritorio usa más columnas, no se muestra un "marco de celular".
- **PWA instalable** (se agrega a la pantalla de inicio y abre en modo standalone).
- **Solo modo claro.** El aero es luz. Se elimina el modo Nox/Lumos.
- Diseño guiado por la skill **Impeccable**. Como el lanzador de Impeccable no corre en
  esta máquina, se trabaja con sus referencias leídas directamente (new-work, craft-floor).

## Mapa de apps (decidido)

| App | Datos | Mundo visual |
|---|---|---|
| **Visitas** (gadget del escritorio, el "contador") | tabla `visitas` | **Frutiger Aero**: gadget de cristal tipo Windows 7, barras Santi / Nico |
| **Quién está** (gadget) | Realtime Presence | Frutiger Aero |
| **Eventos** (el "contador de eventos") | tabla `events` | **Pixel art estilo Stardew Valley** |
| **Jardín** (app NUEVA: "calendario de fotos") | las fotos de `photos` | **Jardín de flores cronológico**, ilustrado, **NO pixel art** (salvo que Santiago lo pida explícitamente) |
| **Tiempo** | fechas fijas en código | **Harry Potter** |
| **Galería** | tabla `photos` + bucket `fotos` | **Harry Potter**. **Acepta videos** además de fotos |
| **To-Do** | tabla `todos` | **Stardew Valley** |
| **Cartas** | tabla `letters` | **Toggle** entre diseño **Windows** y diseño **Harry Potter** (se recuerda por dispositivo) |
| **Música** | tabla `songs` | **Reproductor retro de Windows** |
| **Pelis** (reemplaza el slot del Sombrero) | tabla NUEVA `movies` + API de TMDB | **Netflix retro** (época sobre rojo / DVD) |

El **Sombrero Seleccionador se elimina**: código, estilos y la Copa de las casas. La tabla
`casas` queda en la base sin uso (no se hace una migración destructiva).

## Escritorio (shell)

- **Fondo dibujado en código** (SVG/CSS): cielo, el swoosh tipo aurora, burbujas, colinas
  verdes y brillo. Sin fotos de stock.
- **Grilla de íconos** de apps con etiqueta (4 columnas en el celular). Insignia de "hay algo
  nuevo" en el ícono (se reutiliza la lógica de `novedades.js`).
- **Barra de tareas abajo**: orbe de inicio, reloj, botón de sesión. El **menú inicio** lista
  las apps y el login/logout.
- **Gadgets** sobre el escritorio: Visitas y Quién está.
- **Las apps abren como ventanas de cristal** con barra de título (cerrar). En el celular abren
  maximizadas. El botón "atrás" del teléfono cierra la ventana y vuelve al escritorio (en vez
  de salir del sitio). Escape también cierra.
- Lo que se mantiene de antes: nada se esconde tras el login para leer. Sin sesión se ve todo
  pero sin controles de edición (patrón `alCambiarSesion()`).

## Decisiones técnicas

### Se borra
Todo lo de presentación: `index.html` actual, `clasico.html` (y su entrada en Vite),
`src/jardin/**`, `src/main.js`, `src/jardin.js`, `src/styles/**`, `features/sombrero*.js`,
`features/{intro,decorativo,lechuza,mapa,retratos}.js`, `lib/casas.js`, `lib/sonido.js` y las
fuentes HP que no se reutilicen. El sitio original sigue vivo aparte en GitHub Pages (`main`):
eso no se toca.

### Se conserva (lógica, no presentación)
`lib/supabase.js`, `lib/auth.js`, `lib/imagen.js`, `lib/vivo.js`, `lib/autores.js`,
`lib/presencia.js` (se separa su pintado), la lógica de `visitas` y de `novedades`, y las
fechas de `timers.js`. Los módulos que hoy mezclan datos y DOM (`galeria`, `eventos`, `todos`,
`cartas`, `musica`) se parten en dos capas.

### Estructura nueva
```
index.html                 un solo punto de entrada
src/
  main.js                  arranca el escritorio
  datos/                   capa de datos pura: cargar, suscribir en vivo, CRUD. Sin DOM. Con tests
  escritorio/              shell: fondo, íconos, ventanas, barra de tareas, menú inicio, gadgets
  apps/<app>/              una carpeta por app: su módulo de UI y su CSS (cada mundo aislado)
  lib/                     lo que se conserva
netlify/functions/pelis.mjs  proxy a TMDB (el token nunca llega al navegador)
```
Cada app se monta al abrirse (import dinámico) para que la primera carga del escritorio sea
liviana en el celular.

### Galería con videos
- Se suben al mismo bucket `fotos`. El tipo se deduce de la extensión de `storage_path`
  (mp4/webm/mov): **no hace falta migración**.
- Las fotos se siguen comprimiendo en el navegador. Los videos no (no hay forma liviana en el
  navegador), así que se limita el tamaño con un aviso claro. El plan free de Supabase permite
  50 MB por archivo. **Hay que revisar que el bucket no tenga restringidos los tipos MIME.**
- En la grilla, los videos se muestran con `<video preload="metadata">` y un ícono de play.
  El visor (lightbox) reproduce video.

### Pelis (TMDB)
- La búsqueda usa la API de TMDB a través de una **Netlify Function** (`/api/pelis`) que agrega
  el header `Authorization: Bearer <TMDB_TOKEN>`. Endpoint: `GET /3/search/movie?query=…&language=es-ES`.
  Los pósters se arman con `https://image.tmdb.org/t/p/<tamaño><poster_path>`.
- La lista "para ver después" vive en una tabla nueva `movies`: `tmdb_id`, `title`, `year`,
  `poster_path`, `overview`, `watched`, con las columnas estándar y la misma RLS que las demás
  (lectura pública, escritura autenticada), más realtime. Es compartida entre los dos.
- **Pendiente de Santiago:** crear la API Read Access Token gratuita en TMDB, cargarla en
  Netlify como `TMDB_TOKEN` y aplicar la migración (`supabase db push`).

### PWA
- `vite-plugin-pwa` con `generateSW` y `registerType: 'autoUpdate'`: el sitio se actualiza solo
  al publicar (es un regalo en uso: nadie tiene que "desinstalar" para ver cambios).
- Manifest: `display: standalone`, orientación vertical, colores del aero, íconos generados
  en código y rasterizados con `sharp` (ya es dependencia).
- El service worker precachea solo la app (HTML, JS, CSS, fuentes, íconos). Supabase, TMDB y
  `/api/*` **nunca** se cachean (`navigateFallbackDenylist` para `/api`). Offline se ve el
  escritorio con un aviso de que los datos necesitan conexión.
- `netlify.toml`: `sw.js` y el manifest van con `no-cache`, igual que el HTML.

### Tipografías (propuesta, autoalojadas, sin CDN)
- Aero: **Selawik** (la alternativa abierta de Microsoft a Segoe UI, licencia OFL).
- Harry Potter: se reutilizan Cinzel y EB Garamond, que ya están en `public/fonts`.
- Stardew: una pixel font abierta (p. ej. Pixelify Sans).
- Netflix retro: una condensada display abierta (p. ej. Bebas Neue).
- Íconos: Font Awesome desde npm (ya instalado) donde haga falta; los íconos del escritorio
  se dibujan en código para que tengan el brillo aero.

### Calidad
- **Tests con Vitest** para la capa de datos y la lógica pura (duraciones del Tiempo,
  agrupado cronológico del Jardín, detección foto/video, mapeo de resultados de TMDB).
- `prefers-reduced-motion` respetado en todo. Foco visible, ventanas con `role="dialog"`,
  íconos como `<button>` con nombre accesible.
- Responsive verificado en 320, 360, 390, 430, horizontal y desktop.
- Errores conocidos que no se repiten: nada visible puede depender de un `requestAnimationFrame`
  o de que termine una animación (el estado de reposo es siempre visible). Escape no debe
  cerrar el visor y la ventana a la vez.

### Deploy
Netlify publica hoy `harry-potter`. **Esta rama no se publica sola.** Cuando esté lista se
decide con Santiago si se mergea a `harry-potter` o si se cambia la rama de producción en
Netlify. Mientras tanto, los deploy previews de Netlify sirven para probar en el celular.

### Estado del terreno (nodo 01 hecho, sin diseño)
Se borró todo el front y también los módulos que mezclaban datos y DOM (`features/*`,
`jardin/visitas.js`, `jardin/novedades.js`). Su lógica se rescata desde el historial cuando se
arme `src/datos/`: está intacta en el commit `bb08565` (punta de `harry-potter`). Quedan en
`src/lib` solo `supabase`, `auth`, `imagen`, `vivo`, `autores` y `presencia`. Vitest ya corre
(`npm test`). Fechas del Tiempo que no se pueden perder: **se conocieron el 4 de abril de 2025**;
el de casados (21 de febrero de 2026) está **pausado en cero** a pedido.

## Plan e hitos

Base: tabla inicial (sin historial de calibración). Horas = horas del dev (preparar,
revisar, probar, corregir), no tiempo de agente.

| Nodo | Qué | Depende de | Tipo / riesgo | Horas dev |
|---|---|---|---|---|
| 01 | Limpieza del front viejo, esqueleto nuevo, Vitest | — | infra / Bajo | 2–3 |
| 02 | Capa `src/datos/` con tests (fotos, eventos, todos, cartas, canciones, visitas, presencia) | 01 | datos / Medio ×1.5 (código heredado sin tests) | 5–8 |
| 03 | Escritorio aero: fondo, íconos, ventanas, barra, menú inicio, atrás/Escape | 01 | ui / Alto (define la identidad) | 6–10 |
| 04 | PWA: manifest, íconos, service worker, headers | 03 | infra / Medio ×1.5 (tecnología nueva) | 3–6 |
| 13 | Gadgets aero: Visitas y Quién está | 02, 03 | ui / Bajo | 2–3 |
| 05 | Tiempo (HP) | 03 | ui / Bajo | 2–3 |
| 06 | Galería (HP) + videos + visor | 02, 03 | ui / Medio + datos | 4–8 |
| 10 | Cartas con toggle Windows / HP | 02, 03 | ui / Medio | 3–6 |
| 07 | Eventos (pixel Stardew) | 02, 03 | ui / Medio | 3–6 |
| 08 | To-Do (Stardew) | 02, 03 | ui / Medio | 3–5 |
| 09 | Jardín cronológico de fotos | 02, 03, 06 | ui / Medio | 4–8 |
| 11 | Música: reproductor retro Windows | 02, 03 | ui / Medio | 3–5 |
| 12 | Pelis: función TMDB + migración `movies` + UI Netflix retro | 02, 03 | integracion / Medio ×1.5 (servicio nuevo) | 5–9 |
| 14 | Revisión final (Impeccable), DESIGN.md, CONTEXTO.md | todos | tests + docs | 3–5 |

- **Camino crítico:** 01 → 03 → 06 → 09 → 14.
- **Paralelismo máximo:** con 02 y 03 cerrados, las apps (05–12) avanzan a la vez: cada una
  vive en su carpeta y solo comparte el contrato de ventana del escritorio y la capa de datos.
- **Revisión humana:** 03 (la identidad del escritorio: mirarlo en el celular antes de seguir),
  12 (token de TMDB y migración) y la prueba con sesión (subir foto/video, CRUD).
- **Supuestos:** el bucket `fotos` acepta video; Netlify Functions está disponible en el plan
  del sitio; las cuentas de Santi y Nico siguen siendo las únicas que escriben.

| Hito | Nodos | Horas dev | Días hábiles | Depende del cliente |
|---|---|---|---|---|
| 0. Definición | — | 2–4 | 1 | hecho: estas decisiones |
| 1. Escritorio vivo e instalable | 01, 02, 03, 04, 13 | 25–42 | 5–9 | mirar el escritorio en el celular y aprobarlo |
| 2. Apps Harry Potter | 05, 06, 10 | 13–25 | 3–5 | probar subida de video con sesión (Santiago) |
| 3. Apps Stardew + Jardín | 07, 08, 09 | 15–28 | 3–6 | — |
| 4. Música + Pelis | 11, 12 | 12–22 | 3–5 | token TMDB en Netlify y migración aplicada (Santiago) |
| 5. Cierre | 14 | 4–7 | 1–2 | — |
| **Total** | | **71–128** | **16–28** | |

**Compromiso sugerido:** 28 días hábiles. El Hito 4 arranca completo cuando estén el token de
TMDB y la migración. Se reestima al cerrar el nodo 03 (la identidad del escritorio es el
riesgo alto) con base en la tabla inicial.
