// App 08: To-Do — Diario de Misiones (Stardew Valley)
// Lista compartida en vivo entre Santi y Nico.

import {
    alternarTodo,
    borrarTodo,
    cargarTodos,
    contarPendientes,
    crearTodo,
    limpiarTodosHechos,
    suscribirTodos
} from '../../datos/todos.js';
import { alCambiarSesion, haySesion, usuarioActual } from '../../lib/auth.js';
import { nombreAutor } from '../../lib/autores.js';
import { supabase } from '../../lib/supabase.js';
import '../stardew-mundo.css';
import './todos.css';

const EXCLAMACION_SVG = `
<svg class="sdv-sprite" viewBox="0 0 14 14" width="28" height="28" aria-hidden="true">
  <rect x="2" y="1" width="10" height="12" fill="#ffd83b"/>
  <rect x="1" y="2" width="12" height="10" fill="#ffd83b"/>
  <rect x="2" y="0" width="10" height="1" fill="#3b1f0d"/>
  <rect x="2" y="13" width="10" height="1" fill="#3b1f0d"/>
  <rect x="0" y="2" width="1" height="10" fill="#3b1f0d"/>
  <rect x="13" y="2" width="1" height="10" fill="#3b1f0d"/>
  <rect x="6" y="3" width="2" height="5" fill="#7c2d12"/>
  <rect x="6" y="9" width="2" height="2" fill="#7c2d12"/>
</svg>`;

const CHECK_SVG = `
<svg class="sdv-sprite" viewBox="0 0 12 12" width="18" height="18" aria-hidden="true">
  <rect x="2" y="6" width="2" height="2" fill="#fffdf0"/>
  <rect x="4" y="8" width="2" height="2" fill="#fffdf0"/>
  <rect x="6" y="6" width="2" height="2" fill="#fffdf0"/>
  <rect x="8" y="4" width="2" height="2" fill="#fffdf0"/>
  <rect x="9" y="2" width="2" height="2" fill="#fffdf0"/>
</svg>`;

export async function montar(contenedor) {
    let todos = [];

    const raiz = document.createElement('div');
    raiz.className = 'sdv-mundo app-todos';

    raiz.innerHTML = `
      <div class="sdv-diario sdv-panel">
        <header class="sdv-diario-head">
          <div class="sdv-diario-titulo-wrap">
            <span class="sdv-diario-icono">${EXCLAMACION_SVG}</span>
            <div>
              <h2>Diario de Misiones</h2>
              <p class="sdv-diario-conteo" aria-live="polite">Cargando tareas...</p>
            </div>
          </div>
          <button type="button" class="sdv-btn sdv-btn--madera sdv-limpiar oculto">Limpiar hechas</button>
        </header>

        <div class="sdv-progreso" aria-hidden="true">
          <div class="sdv-progreso-barra"></div>
        </div>

        <form class="sdv-todo-form" aria-label="Agregar nueva tarea">
          <input type="text" name="text" class="sdv-todo-input" maxlength="160" placeholder="Nueva misión juntos..." autocomplete="off">
          <button type="submit" class="sdv-btn sdv-todo-add">Añadir</button>
        </form>

        <ul class="sdv-todo-lista" aria-live="polite">
          <li class="sdv-todo-vacio">Abriendo el diario...</li>
        </ul>
      </div>
    `;

    const conteoEl = raiz.querySelector('.sdv-diario-conteo');
    const progresoEl = raiz.querySelector('.sdv-progreso-barra');
    const limpiarBtn = raiz.querySelector('.sdv-limpiar');
    const form = raiz.querySelector('.sdv-todo-form');
    const input = raiz.querySelector('.sdv-todo-input');
    const addBtn = raiz.querySelector('.sdv-todo-add');
    const listaEl = raiz.querySelector('.sdv-todo-lista');

    contenedor.appendChild(raiz);

    function pintar() {
        const { pendientes, hechos, total } = contarPendientes(todos);
        conteoEl.textContent =
            total === 0 ? 'Sin misiones todavía' : `${pendientes} de ${total} pendientes`;

        const pct = total === 0 ? 0 : Math.round((hechos / total) * 100);
        progresoEl.style.width = `${pct}%`;

        limpiarBtn.classList.toggle('oculto', !haySesion() || hechos === 0);

        listaEl.replaceChildren();
        if (todos.length === 0) {
            const li = document.createElement('li');
            li.className = 'sdv-todo-vacio';
            li.textContent = haySesion()
                ? 'El diario está vacío. ¡Escribí la primera misión arriba!'
                : 'No hay misiones anotadas todavía.';
            listaEl.appendChild(li);
            return;
        }

        const puedeEditar = haySesion();

        for (const todo of todos) {
            const li = document.createElement('li');
            li.className = 'sdv-todo-item' + (todo.done ? ' hecha' : '');

            const check = document.createElement('button');
            check.type = 'button';
            check.className = 'sdv-todo-check' + (todo.done ? ' marcada' : '');
            check.disabled = !puedeEditar;
            check.setAttribute('aria-label', todo.done ? 'Marcar pendiente' : 'Marcar hecha');
            if (todo.done) check.innerHTML = CHECK_SVG;
            check.addEventListener('click', () => alternar(todo));

            const textoWrap = document.createElement('div');
            textoWrap.className = 'sdv-todo-texto-wrap';

            const texto = document.createElement('span');
            texto.className = 'sdv-todo-texto';
            texto.textContent = todo.text;
            textoWrap.appendChild(texto);

            const autor = nombreAutor(todo.created_by);
            if (autor) {
                const chip = document.createElement('span');
                chip.className = `sdv-autor sdv-autor--${autor.toLowerCase()}`;
                chip.textContent = autor;
                textoWrap.appendChild(chip);
            }

            li.append(check, textoWrap);

            if (puedeEditar) {
                const borrar = document.createElement('button');
                borrar.type = 'button';
                borrar.className = 'sdv-btn sdv-btn--rojo sdv-todo-borrar';
                borrar.setAttribute('aria-label', `Borrar tarea ${todo.text}`);
                borrar.textContent = '×';
                borrar.addEventListener('click', () => eliminar(todo));
                li.appendChild(borrar);
            }

            listaEl.appendChild(li);
        }
    }

    async function cargar() {
        const { data, error } = await cargarTodos();
        if (error) {
            listaEl.innerHTML = `
              <li class="sdv-todo-vacio">
                <p>No se pudieron cargar las tareas.</p>
                <button type="button" class="sdv-btn sdv-reintentar">Reintentar</button>
              </li>`;
            listaEl.querySelector('.sdv-reintentar')?.addEventListener('click', cargar);
            return;
        }
        todos = data;
        pintar();
    }

    async function agregar() {
        const texto = input.value.trim();
        if (!texto || !haySesion()) return;

        input.value = '';
        const temporal = {
            id: `temp-${Date.now()}`,
            text: texto,
            done: false,
            created_by: usuarioActual()
        };
        todos = [...todos, temporal];
        pintar();

        const { data, error } = await crearTodo(texto);
        if (error) {
            todos = todos.filter((t) => t.id !== temporal.id);
            input.value = texto;
            pintar();
            return;
        }

        todos = todos.map((t) => (t.id === temporal.id ? data : t));
        pintar();
    }

    async function alternar(todo) {
        if (!haySesion()) return;
        const nuevo = !todo.done;
        todo.done = nuevo;
        pintar();

        const { error } = await alternarTodo(todo.id, nuevo);
        if (error) {
            todo.done = !nuevo;
            pintar();
        }
    }

    async function eliminar(todo) {
        if (!haySesion()) return;
        const previos = todos;
        todos = todos.filter((t) => t.id !== todo.id);
        pintar();

        const { error } = await borrarTodo(todo.id);
        if (error) {
            todos = previos;
            pintar();
        }
    }

    async function limpiarHechas() {
        if (!haySesion()) return;
        const ids = todos.filter((t) => t.done).map((t) => t.id);
        if (ids.length === 0) return;

        const previos = todos;
        todos = todos.filter((t) => !t.done);
        pintar();

        const { error } = await limpiarTodosHechos(ids);
        if (error) {
            todos = previos;
            pintar();
        }
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        agregar();
    });
    limpiarBtn.addEventListener('click', limpiarHechas);

    const cancelarSesion = alCambiarSesion(() => {
        const puedeEditar = haySesion();
        input.disabled = !puedeEditar;
        addBtn.disabled = !puedeEditar;
        input.placeholder = puedeEditar
            ? 'Nueva misión juntos...'
            : 'Iniciá sesión para editar el diario';
        pintar();
    });

    await cargar();
    const canal = suscribirTodos(cargar);

    return () => {
        cancelarSesion();
        if (canal) supabase.removeChannel(canal);
    };
}
