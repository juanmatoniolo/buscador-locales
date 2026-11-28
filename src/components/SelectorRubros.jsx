// src/components/SelectorRubros.jsx
// Chips para activar rubros, con atajos "todos/ninguno" y alta de rubros propios.
"use client";

import { useState } from "react";
import estilos from "./Formulario.module.css";

export default function SelectorRubros({ sugeridos, elegidos, onCambiar }) {
  const [extras, setExtras] = useState([]);
  const [nuevo, setNuevo] = useState("");
  const todos = [...sugeridos, ...extras];

  const alternar = (r) => onCambiar(elegidos.includes(r) ? elegidos.filter((x) => x !== r) : [...elegidos, r]);

  function agregar() {
    const r = nuevo.trim().toLowerCase().slice(0, 40);
    setNuevo("");
    if (r.length < 2 || elegidos.length >= 20) return;
    if (!todos.includes(r)) setExtras((x) => [...x, r]);
    if (!elegidos.includes(r)) onCambiar([...elegidos, r]);
  }

  return (
    <fieldset className={estilos.campo}>
      <legend className={estilos.legendAtajos}>
        <span>Rubros <span className={estilos.opcional}>({elegidos.length})</span></span>
        <span className={estilos.atajos}>
          <button type="button" onClick={() => onCambiar(todos.slice(0, 20))}>Todos</button>
          <button type="button" onClick={() => onCambiar([])}>Ninguno</button>
        </span>
      </legend>
      <div className={estilos.chips}>
        {todos.map((r) => (
          <button
            key={r}
            type="button"
            className={estilos.chip}
            aria-pressed={elegidos.includes(r)}
            onClick={() => alternar(r)}
          >
            {r}
          </button>
        ))}
      </div>
      <div className={estilos.agregar}>
        <label htmlFor="rubro-nuevo" className="sr-only">Agregar rubro</label>
        <input
          id="rubro-nuevo"
          className={estilos.input}
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregar(); } }}
          placeholder="Otro rubro, ej: bodegón"
          maxLength={40}
        />
        <button type="button" className={estilos.botonSecundario} onClick={agregar} disabled={nuevo.trim().length < 2}>
          Agregar
        </button>
      </div>
    </fieldset>
  );
}

/*
RESUMEN
- Que hace: muestra los rubros como chips (aria-pressed), permite elegir todos/ninguno y sumar propios (max 20).
- Recibe: sugeridos, elegidos y onCambiar(lista).
- Depende de: Formulario.module.css (comparte estilos con el formulario).
*/
