// Catálogo de las 8 apps del Escritorio Aero.
// Cada app declara su mundo visual y un cargador dinámico (lazy import)
// que se conectará a src/apps/<id>/index.js en los nodos 05–12.

import { ICONOS_APPS } from './iconos.js';

export const APPS = [
    {
        id: 'tiempo',
        nombre: 'Tiempo',
        descripcion: 'Contadores desde que nos conocimos',
        mundo: 'Harry Potter',
        conNovedades: false,
        icono: ICONOS_APPS.tiempo,
        cargar: () => import('../apps/tiempo/index.js')
    },
    {
        id: 'galeria',
        nombre: 'Galería',
        descripcion: 'Fotos y videos compartidos',
        mundo: 'Harry Potter',
        conNovedades: true,
        icono: ICONOS_APPS.galeria,
        cargar: () => import('../apps/galeria/index.js')
    },
    {
        id: 'jardin',
        nombre: 'Jardín',
        descripcion: 'Calendario ilustrado de recuerdos',
        mundo: 'Jardín ilustrado',
        conNovedades: false,
        icono: ICONOS_APPS.jardin,
        cargar: () => import('../apps/jardin/index.js')
    },
    {
        id: 'eventos',
        nombre: 'Eventos',
        descripcion: 'Línea de tiempo de momentos',
        mundo: 'Stardew Valley',
        conNovedades: true,
        icono: ICONOS_APPS.eventos,
        cargar: () => import('../apps/eventos/index.js')
    },
    {
        id: 'todos',
        nombre: 'To-Do',
        descripcion: 'Lista compartida en vivo',
        mundo: 'Stardew Valley',
        conNovedades: true,
        icono: ICONOS_APPS.todos,
        cargar: () => import('../apps/todos/index.js')
    },
    {
        id: 'cartas',
        nombre: 'Cartas',
        descripcion: 'Notas con sello y fecha',
        mundo: 'Windows / Harry Potter',
        conNovedades: true,
        icono: ICONOS_APPS.cartas,
        cargar: () => import('../apps/cartas/index.js')
    },
    {
        id: 'musica',
        nombre: 'Música',
        descripcion: 'Nuestras canciones en reproductor retro',
        mundo: 'Windows retro',
        conNovedades: true,
        icono: ICONOS_APPS.musica,
        cargar: () => import('../apps/musica/index.js')
    },
    {
        id: 'pelis',
        nombre: 'Pelis',
        descripcion: 'Lista para ver juntos',
        mundo: 'Netflix retro',
        conNovedades: true,
        icono: ICONOS_APPS.pelis,
        cargar: () => import('../apps/pelis/index.js')
    }
];

export function obtenerApp(id) {
    return APPS.find((app) => app.id === id) ?? null;
}
