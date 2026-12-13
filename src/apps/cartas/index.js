// App 10: Cartas — Dos mundos completos con toggle recordado por dispositivo:
// 1. Harry Potter: sobres físicos de pergamino con solapa triangular y sello de lacre que se abren en carta real.
// 2. Windows: cliente de correo estilo Windows Mail Vista/7 (carpetas, bandeja de entrada y panel de lectura).

import {
    borrarCarta,
    cargarCartas,
    crearCarta,
    formatearFechaCarta,
    ordenarCartas,
    suscribirCartas
} from '../../datos/cartas.js';
import { alCambiarSesion, haySesion, usuarioActual } from '../../lib/auth.js';
import { nombreAutor } from '../../lib/autores.js';
import { supabase } from '../../lib/supabase.js';
import '../hp-mundo.css';
import './cartas.css';

const CLAVE_ESTILO = 'cartas-estilo';

function leerEstiloGuardado() {
    try {
        return localStorage.getItem(CLAVE_ESTILO) === 'windows' ? 'windows' : 'hp';
    } catch {
        return 'hp';
    }
}

function guardarEstilo(estilo) {
    try {
        localStorage.setItem(CLAVE_ESTILO, estilo);
    } catch {
        // Sin storage
    }
}

function resumenAsunto(texto) {
    const primera = (texto ?? '').split('\n').find((l) => l.trim()) ?? '';
    const limpia = primera.trim();
    return limpia.length > 58 ? `${limpia.slice(0, 58)}…` : limpia || 'Sin asunto';
}

export async function montar(contenedor) {
    let estiloActual = leerEstiloGuardado();
    let cartas = [];
    let filtroCarpeta = 'todas'; // 'todas' | 'Santi' | 'Nico'
    let cartaSeleccionadaId = null;
    let vistaMovilLectura = false;
    let redactando = false;

    const raiz = document.createElement('div');
    raiz.className = 'hp-mundo app-cartas';
    raiz.dataset.estilo = estiloActual;

    raiz.innerHTML = `
      <header class="cartas-top">
        <div class="cartas-top-izq">
          <h2 class="cartas-titulo">Lechucería</h2>
          <p class="cartas-sub">Sobres sellados con lacre</p>
        </div>
        <div class="cartas-top-der">
          <button type="button" class="cartas-btn-nueva oculto">Escribir carta</button>
          <div class="cartas-toggle" role="group" aria-label="Estilo de Cartas">
            <button type="button" class="cartas-toggle-btn" data-set-estilo="hp">Harry Potter</button>
            <button type="button" class="cartas-toggle-btn" data-set-estilo="windows">Windows Mail</button>
          </div>
        </div>
      </header>

      <form class="cartas-form oculto" aria-label="Escribir una carta">
        <div class="cartas-form-head">
          <strong class="cartas-form-titulo">Nueva carta</strong>
          <button type="button" class="cartas-form-cerrar" aria-label="Cancelar redacción">Cancelar</button>
        </div>
        <label class="cartas-campo">
          <span>Mensaje</span>
          <textarea name="body" rows="5" required placeholder="Escribí tu carta..."></textarea>
        </label>
        <div class="cartas-form-pie">
          <label class="cartas-campo cartas-campo--fecha">
            <span>Fecha</span>
            <input type="date" name="writtenOn">
          </label>
          <div class="cartas-form-acciones">
            <span class="cartas-estado" role="status" aria-live="polite"></span>
            <button type="submit" class="cartas-btn-enviar">Sellar y enviar</button>
          </div>
        </div>
      </form>

      <div class="cartas-escenario" aria-live="polite">
        <p class="cartas-mensaje">Buscando cartas...</p>
      </div>
    `;

    const tituloEl = raiz.querySelector('.cartas-titulo');
    const subEl = raiz.querySelector('.cartas-sub');
    const btnNueva = raiz.querySelector('.cartas-btn-nueva');
    const form = raiz.querySelector('.cartas-form');
    const formTitulo = raiz.querySelector('.cartas-form-titulo');
    const formCerrar = raiz.querySelector('.cartas-form-cerrar');
    const estadoEl = raiz.querySelector('.cartas-estado');
    const btnEnviar = raiz.querySelector('.cartas-btn-enviar');
    const escenario = raiz.querySelector('.cartas-escenario');
    const toggleBtns = [...raiz.querySelectorAll('[data-set-estilo]')];

    function actualizarCabecera() {
        const esWin = estiloActual === 'windows';
        tituloEl.textContent = esWin ? 'Windows Mail' : 'Lechucería';
        subEl.textContent = esWin
            ? `Bandeja de entrada (${cartas.length})`
            : 'Sobres sellados con lacre';
        btnNueva.textContent = esWin ? 'Correo nuevo' : 'Escribir carta';
        formTitulo.textContent = esWin ? 'Nuevo mensaje de correo' : 'Escribir en pergamino';
        btnEnviar.textContent = esWin ? 'Enviar' : 'Sellar y guardar';
    }

    function aplicarEstilo(nuevo) {
        estiloActual = nuevo === 'windows' ? 'windows' : 'hp';
        raiz.dataset.estilo = estiloActual;
        guardarEstilo(estiloActual);
        toggleBtns.forEach((b) => {
            const activo = b.dataset.setEstilo === estiloActual;
            b.classList.toggle('activo', activo);
            b.setAttribute('aria-pressed', String(activo));
        });
        vistaMovilLectura = false;
        actualizarCabecera();
        pintar();
    }

    toggleBtns.forEach((btn) => {
        btn.addEventListener('click', () => aplicarEstilo(btn.dataset.setEstilo));
    });

    btnNueva.addEventListener('click', () => {
        redactando = !redactando;
        form.classList.toggle('oculto', !redactando);
        if (redactando) form.elements.body.focus();
    });

    formCerrar.addEventListener('click', () => {
        redactando = false;
        form.classList.add('oculto');
    });

    function pintar() {
        actualizarCabecera();
        escenario.replaceChildren();

        if (cartas.length === 0) {
            const p = document.createElement('p');
            p.className = 'cartas-mensaje';
            p.textContent = haySesion()
                ? 'Todavía no hay cartas. Escribí la primera.'
                : 'Todavía no hay cartas guardadas.';
            escenario.appendChild(p);
            return;
        }

        if (estiloActual === 'windows') {
            pintarWindowsMail();
        } else {
            pintarSobresHogwarts();
        }
    }

    // ── MODO 1: LITERAL CARTAS / SOBRES DE HOGWARTS ──────────
    function pintarSobresHogwarts() {
        const mesa = document.createElement('div');
        mesa.className = 'hp-mesa-sobres';

        cartas.forEach((carta, idx) => {
            const autor = nombreAutor(carta.created_by);
            const sobre = document.createElement('article');
            sobre.className = 'hp-sobre';
            sobre.style.setProperty('--giro', `${idx % 2 === 0 ? -0.7 : 0.65}deg`);

            // Frente físico del sobre cerrado (solapa triangular + lacre S·N)
            const frente = document.createElement('button');
            frente.type = 'button';
            frente.className = 'hp-sobre-frente';
            frente.setAttribute('aria-expanded', 'false');
            frente.innerHTML = `
              <span class="hp-sobre-solapa" aria-hidden="true"></span>
              <span class="hp-sobre-pliegue-izq" aria-hidden="true"></span>
              <span class="hp-sobre-pliegue-der" aria-hidden="true"></span>
              <span class="hp-sobre-lacre" aria-hidden="true">
                <span class="hp-sobre-lacre-marca">S<i>·</i>N</span>
              </span>
              <span class="hp-sobre-direccion">
                <strong class="hp-sobre-fecha">${formatearFechaCarta(carta.written_on)}</strong>
                <span class="hp-sobre-remitente">${autor ? `Sellada por ${autor}` : 'Para nosotros'}</span>
              </span>
              <span class="hp-sobre-pista">Romper sello</span>
            `;

            // Hoja desplegada de pergamino real
            const hoja = document.createElement('div');
            hoja.className = 'hp-hoja';
            hoja.hidden = true;

            const cuerpo = document.createElement('p');
            cuerpo.className = 'hp-hoja-texto';
            cuerpo.textContent = carta.body;

            const pieHoja = document.createElement('div');
            pieHoja.className = 'hp-hoja-pie';

            const firma = document.createElement('span');
            firma.className = 'hp-hoja-firma';
            firma.textContent = autor ? `— ${autor}` : '— Con cariño';
            pieHoja.appendChild(firma);

            if (haySesion()) {
                const borrarBtn = document.createElement('button');
                borrarBtn.type = 'button';
                borrarBtn.className = 'hp-hoja-borrar';
                borrarBtn.textContent = 'Quemar carta';
                borrarBtn.addEventListener('click', () => eliminar(carta));
                pieHoja.appendChild(borrarBtn);
            }

            hoja.append(cuerpo, pieHoja);

            frente.addEventListener('click', () => {
                const abierta = sobre.classList.toggle('abierta');
                frente.setAttribute('aria-expanded', String(abierta));
                hoja.hidden = !abierta;
                frente.querySelector('.hp-sobre-pista').textContent = abierta
                    ? 'Guardar en el sobre'
                    : 'Romper sello';
            });

            sobre.append(frente, hoja);
            mesa.appendChild(sobre);
        });

        escenario.appendChild(mesa);
    }

    // ── MODO 2: LITERAL BANDEJA DE MAILS (WINDOWS MAIL VISTA) ─
    function pintarWindowsMail() {
        const filtradas = cartas.filter((c) => {
            if (filtroCarpeta === 'todas') return true;
            return nombreAutor(c.created_by) === filtroCarpeta;
        });

        if (!cartaSeleccionadaId || !filtradas.some((c) => c.id === cartaSeleccionadaId)) {
            cartaSeleccionadaId = filtradas[0]?.id ?? null;
        }
        const seleccionada = filtradas.find((c) => c.id === cartaSeleccionadaId) ?? null;

        const cliente = document.createElement('div');
        cliente.className = 'wm-cliente' + (vistaMovilLectura ? ' wm-modo-lectura' : '');

        // Carpetas a la izquierda (Bandeja, Santi, Nico)
        const carpetas = document.createElement('aside');
        carpetas.className = 'wm-carpetas';
        carpetas.setAttribute('aria-label', 'Carpetas de correo');

        const nSanti = cartas.filter((c) => nombreAutor(c.created_by) === 'Santi').length;
        const nNico = cartas.filter((c) => nombreAutor(c.created_by) === 'Nico').length;

        const defs = [
            { id: 'todas', nombre: 'Bandeja de entrada', n: cartas.length },
            { id: 'Santi', nombre: 'De Santi', n: nSanti },
            { id: 'Nico', nombre: 'De Nico', n: nNico }
        ];

        for (const c of defs) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'wm-carpeta-btn' + (filtroCarpeta === c.id ? ' activa' : '');
            btn.innerHTML = `
              <span class="wm-carpeta-nombre">${c.nombre}</span>
              <span class="wm-carpeta-conteo">${c.n}</span>
            `;
            btn.addEventListener('click', () => {
                filtroCarpeta = c.id;
                vistaMovilLectura = false;
                pintar();
            });
            carpetas.appendChild(btn);
        }

        // Lista de correos
        const bandeja = document.createElement('section');
        bandeja.className = 'wm-bandeja';
        bandeja.setAttribute('aria-label', 'Mensajes');

        const encabezadoTabla = document.createElement('div');
        encabezadoTabla.className = 'wm-tabla-head';
        encabezadoTabla.innerHTML = '<span>De</span><span>Asunto</span><span>Fecha</span>';
        bandeja.appendChild(encabezadoTabla);

        const listaFilas = document.createElement('div');
        listaFilas.className = 'wm-filas';

        if (filtradas.length === 0) {
            listaFilas.innerHTML = '<p class="wm-vacio">No hay correos en esta carpeta.</p>';
        } else {
            for (const carta of filtradas) {
                const autor = nombreAutor(carta.created_by) ?? 'Nosotros';
                const fila = document.createElement('button');
                fila.type = 'button';
                fila.className = 'wm-fila' + (carta.id === cartaSeleccionadaId ? ' seleccionada' : '');

                const de = document.createElement('span');
                de.className = 'wm-col-de';
                de.textContent = autor;

                const asunto = document.createElement('span');
                asunto.className = 'wm-col-asunto';
                asunto.textContent = resumenAsunto(carta.body);

                const fecha = document.createElement('span');
                fecha.className = 'wm-col-fecha';
                fecha.textContent = carta.written_on ?? 'Sin fecha';

                fila.append(de, asunto, fecha);
                fila.addEventListener('click', () => {
                    cartaSeleccionadaId = carta.id;
                    vistaMovilLectura = true;
                    pintar();
                });
                listaFilas.appendChild(fila);
            }
        }
        bandeja.appendChild(listaFilas);

        // Panel de lectura del correo seleccionado
        const lectura = document.createElement('section');
        lectura.className = 'wm-lectura';
        lectura.setAttribute('aria-label', 'Panel de lectura');

        if (!seleccionada) {
            lectura.innerHTML = '<p class="wm-vacio">Seleccioná un correo para leerlo.</p>';
        } else {
            const autor = nombreAutor(seleccionada.created_by) ?? 'Nosotros';

            const volverBar = document.createElement('div');
            volverBar.className = 'wm-lectura-volver';
            const volverBtn = document.createElement('button');
            volverBtn.type = 'button';
            volverBtn.className = 'wm-btn-vista';
            volverBtn.textContent = '← Volver a la bandeja';
            volverBtn.addEventListener('click', () => {
                vistaMovilLectura = false;
                pintar();
            });
            volverBar.appendChild(volverBtn);

            const cab = document.createElement('header');
            cab.className = 'wm-mail-header';

            const asuntoH = document.createElement('h3');
            asuntoH.className = 'wm-mail-asunto';
            asuntoH.textContent = resumenAsunto(seleccionada.body);

            const meta = document.createElement('dl');
            meta.className = 'wm-mail-meta';
            meta.innerHTML = `
              <div><dt>De:</dt><dd>${autor}</dd></div>
              <div><dt>Para:</dt><dd>Santi &amp; Nico</dd></div>
              <div><dt>Fecha:</dt><dd>${formatearFechaCarta(seleccionada.written_on)}</dd></div>
            `;

            cab.append(asuntoH, meta);

            if (haySesion()) {
                const borrarBtn = document.createElement('button');
                borrarBtn.type = 'button';
                borrarBtn.className = 'wm-btn-vista wm-btn-borrar';
                borrarBtn.textContent = 'Eliminar';
                borrarBtn.addEventListener('click', () => eliminar(seleccionada));
                cab.appendChild(borrarBtn);
            }

            const cuerpo = document.createElement('div');
            cuerpo.className = 'wm-mail-cuerpo';
            const p = document.createElement('p');
            p.textContent = seleccionada.body;
            cuerpo.appendChild(p);

            lectura.append(volverBar, cab, cuerpo);
        }

        cliente.append(carpetas, bandeja, lectura);
        escenario.appendChild(cliente);
    }

    async function cargar() {
        const { data, error } = await cargarCartas();
        if (error) {
            escenario.innerHTML = `
              <div class="cartas-error">
                <p>No se pudieron cargar las cartas.</p>
                <button type="button" class="cartas-reintentar">Reintentar</button>
              </div>`;
            escenario.querySelector('.cartas-reintentar')?.addEventListener('click', cargar);
            return;
        }
        cartas = data;
        pintar();
    }

    async function eliminar(carta) {
        if (!haySesion()) return;
        if (!window.confirm('¿Borrar esta carta?')) return;

        const previas = cartas;
        cartas = cartas.filter((c) => c.id !== carta.id);
        vistaMovilLectura = false;
        pintar();

        const { error } = await borrarCarta(carta.id);
        if (error) {
            cartas = previas;
            pintar();
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!haySesion()) return;

        const body = form.elements.body.value.trim();
        if (!body) return;
        const writtenOn = form.elements.writtenOn.value || null;

        btnEnviar.disabled = true;
        estadoEl.textContent = 'Enviando...';

        const temporal = {
            id: `temp-${Date.now()}`,
            body,
            written_on: writtenOn,
            created_at: new Date().toISOString(),
            created_by: usuarioActual()
        };
        cartas = ordenarCartas([temporal, ...cartas]);
        cartaSeleccionadaId = temporal.id;
        pintar();

        const { data, error } = await crearCarta({ body, writtenOn });
        btnEnviar.disabled = false;

        if (error) {
            cartas = cartas.filter((c) => c.id !== temporal.id);
            pintar();
            estadoEl.textContent = `Error: ${error.message}`;
            return;
        }

        cartas = ordenarCartas(cartas.map((c) => (c.id === temporal.id ? data : c)));
        cartaSeleccionadaId = data.id;
        redactando = false;
        form.reset();
        form.classList.add('oculto');
        estadoEl.textContent = '';
        pintar();
    });

    aplicarEstilo(estiloActual);
    contenedor.appendChild(raiz);

    const cancelarSesion = alCambiarSesion(() => {
        const logueado = haySesion();
        btnNueva.classList.toggle('oculto', !logueado);
        if (!logueado) {
            redactando = false;
            form.classList.add('oculto');
        }
        pintar();
    });

    await cargar();
    const canal = suscribirCartas(cargar);

    return () => {
        cancelarSesion();
        if (canal) supabase.removeChannel(canal);
    };
}
