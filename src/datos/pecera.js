// Motor puro de la Pecera ASCII (estilo asciiquarium) para SNos.
// Mantiene una grilla fija de COLS x FILAS y produce líneas con tokens de color.

export const PECERA_COLS = 24;
export const PECERA_FILAS = 9;

export const FRASES_PECERA = [
    '♥ blub!',
    'Santi te saluda',
    'Nico: ♥',
    '*glub glub*',
    '¡ñam ñam!',
    'toc-toc °oO'
];

export function crearEstadoPecera() {
    return {
        tick: 0,
        peces: [
            {
                id: 'santi',
                x: 2,
                y: 2,
                dir: 1, // 1 = derecha, -1 = izquierda
                der: '><(((°>',
                izq: '<°)))><',
                clase: 'ascii-santi'
            },
            {
                id: 'nico',
                x: 14,
                y: 5,
                dir: -1,
                der: '><(((º>',
                izq: '<º)))><',
                clase: 'ascii-nico'
            }
        ],
        burbujas: [
            { x: 5, y: 6, char: '°', clase: 'ascii-burbuja' },
            { x: 18, y: 4, char: 'o', clase: 'ascii-burbuja' }
        ],
        migas: []
    };
}

export function agregarToquePecera(estado, col) {
    const x = Math.max(1, Math.min(PECERA_COLS - 2, Math.round(col)));
    estado.burbujas.push(
        { x, y: 5, char: '♥', clase: 'ascii-corazon' },
        { x: Math.max(1, x - 1), y: 6, char: 'o', clase: 'ascii-burbuja' },
        { x: Math.min(PECERA_COLS - 2, x + 1), y: 7, char: '°', clase: 'ascii-burbuja' }
    );
    estado.migas.push(
        { x, y: 1, char: '*' },
        { x: Math.min(PECERA_COLS - 2, x + 1), y: 1, char: '·' }
    );
    // Limitar para que nunca crezca sin control
    if (estado.burbujas.length > 14) estado.burbujas.splice(0, estado.burbujas.length - 14);
    if (estado.migas.length > 8) estado.migas.splice(0, estado.migas.length - 8);
}

export function avanzarPecera(estado) {
    estado.tick += 1;

    for (const pez of estado.peces) {
        // Nico se mueve un pelín más suave (cada tick salvo 1 de cada 4) para no ir sincronizados
        if (pez.id === 'nico' && estado.tick % 4 === 0) continue;

        const largo = pez.der.length;
        const maxX = PECERA_COLS - largo;
        pez.x += pez.dir;

        if (pez.x >= maxX) {
            pez.x = maxX;
            pez.dir = -1;
            pez.y = pez.id === 'santi' ? (estado.tick % 2 === 0 ? 2 : 3) : (estado.tick % 2 === 0 ? 5 : 4);
        } else if (pez.x <= 0) {
            pez.x = 0;
            pez.dir = 1;
            pez.y = pez.id === 'santi' ? (estado.tick % 2 === 0 ? 3 : 2) : (estado.tick % 2 === 0 ? 4 : 5);
        }

        // Ocasionalmente suelta una burbujita desde la boca
        if (estado.tick % 7 === 0 && pez.id === 'santi') {
            const bocaX = pez.dir === 1 ? Math.min(PECERA_COLS - 1, pez.x + largo) : Math.max(0, pez.x - 1);
            estado.burbujas.push({ x: bocaX, y: Math.max(1, pez.y - 1), char: '°', clase: 'ascii-burbuja' });
        }
    }

    // Subir burbujas y corazones
    for (const b of estado.burbujas) {
        b.y -= 1;
        if (b.clase === 'ascii-burbuja') {
            b.char = b.y <= 2 ? 'O' : b.y <= 4 ? 'o' : '°';
        }
    }
    estado.burbujas = estado.burbujas.filter((b) => b.y >= 1);

    // Burbuja ambiental desde las algas
    if (estado.tick % 5 === 0 && estado.burbujas.length < 8) {
        const origenX = estado.tick % 10 === 0 ? 3 : PECERA_COLS - 4;
        estado.burbujas.push({ x: origenX, y: PECERA_FILAS - 3, char: '°', clase: 'ascii-burbuja' });
    }

    // Bajar miguitas
    for (const m of estado.migas) {
        m.y += 1;
    }
    estado.migas = estado.migas.filter((m) => m.y < PECERA_FILAS - 1);
}

function escaparHtml(c) {
    if (c === '<') return '&lt;';
    if (c === '>') return '&gt;';
    if (c === '&') return '&amp;';
    return c;
}

/**
 * Renderiza el frame actual como matriz de celdas y devuelve HTML seguro con spans de color.
 */
export function renderizarPeceraHtml(estado) {
    const grilla = Array.from({ length: PECERA_FILAS }, () =>
        Array.from({ length: PECERA_COLS }, () => ({ ch: ' ', cls: '' }))
    );

    const poner = (x, y, ch, cls) => {
        if (y < 0 || y >= PECERA_FILAS || x < 0 || x >= PECERA_COLS) return;
        grilla[y][x] = { ch, cls };
    };

    // Fila 0: olas de la superficie
    const patronOla = '~^~-';
    for (let x = 0; x < PECERA_COLS; x++) {
        const ch = patronOla[(x + estado.tick) % patronOla.length];
        poner(x, 0, ch, 'ascii-ola');
    }

    // Algas en filas inferiores (meciéndose según tick)
    const fase = Math.floor(estado.tick / 3) % 2;
    const algasCols = [2, 4, PECERA_COLS - 5, PECERA_COLS - 3];
    for (const col of algasCols) {
        poner(col, PECERA_FILAS - 2, fase === 0 ? '(' : ')', 'ascii-alga');
        poner(col, PECERA_FILAS - 3, fase === 0 ? ')' : '(', 'ascii-alga');
        if (col === 2 || col === PECERA_COLS - 3) {
            poner(col, PECERA_FILAS - 4, fase === 0 ? '(' : ')', 'ascii-alga');
        }
    }

    // Fondo marino (última fila)
    const fondo = '..o..___..*....___..o...';
    for (let x = 0; x < PECERA_COLS; x++) {
        poner(x, PECERA_FILAS - 1, fondo[x % fondo.length], 'ascii-arena');
    }

    // Miguitas de comida
    for (const m of estado.migas) {
        poner(m.x, m.y, m.char, 'ascii-miga');
    }

    // Burbujas y corazones
    for (const b of estado.burbujas) {
        poner(b.x, b.y, b.char, b.clase);
    }

    // Peces Santi y Nico (encima de algas/burbujas)
    for (const pez of estado.peces) {
        const sprite = pez.dir === 1 ? pez.der : pez.izq;
        for (let i = 0; i < sprite.length; i++) {
            poner(pez.x + i, pez.y, sprite[i], pez.clase);
        }
    }

    // Serializar cada fila agrupando celdas contiguas de la misma clase
    return grilla
        .map((fila) => {
            let out = '';
            let clsActual = '';
            let buf = '';

            const volcar = () => {
                if (!buf) return;
                out += clsActual ? `<span class="${clsActual}">${buf}</span>` : buf;
                buf = '';
            };

            for (const celda of fila) {
                if (celda.cls !== clsActual) {
                    volcar();
                    clsActual = celda.cls;
                }
                buf += escaparHtml(celda.ch);
            }
            volcar();
            return out;
        })
        .join('\n');
}
