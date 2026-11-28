// src/components/Formulario.jsx
// Formulario de busqueda: ciudad, provincia, rubros, paginas y opciones.
"use client";

import { useState } from "react";
import SelectorRubros from "./SelectorRubros";
import estilos from "./Formulario.module.css";

const PROVINCIAS = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos",
  "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta",
  "San Juan", "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];

export default function Formulario({ rubrosDefault, buscando, onBuscar }) {
  const [ciudad, setCiudad] = useState("");
  const [provincia, setProvincia] = useState("");
  const [rubros, setRubros] = useState(rubrosDefault);
  const [paginas, setPaginas] = useState(3);
  const [soloCelular, setSoloCelular] = useState(false);
  const [buscarIg, setBuscarIg] = useState(true);
  const [error, setError] = useState("");

  const consultas = rubros.length * paginas;

  function enviar(ev) {
    ev.preventDefault();
    if (ciudad.trim().length < 2) return setError("Escribí una ciudad");
    if (!rubros.length) return setError("Elegí al menos un rubro");
    setError("");
    onBuscar({ ciudad: ciudad.trim(), provincia, rubros, paginas, soloCelular, buscarIg });
  }

  return (
    <form className={estilos.tarjeta} onSubmit={enviar} noValidate>
      <div className={estilos.campo}>
        <label htmlFor="ciudad">Ciudad o barrio</label>
        <input
          id="ciudad"
          className={estilos.input}
          value={ciudad}
          onChange={(e) => setCiudad(e.target.value)}
          placeholder="Ej: Rosario o Palermo, Buenos Aires"
          autoComplete="address-level2"
          aria-invalid={error === "Escribí una ciudad" || undefined}
          aria-describedby={error ? "error-form" : undefined}
          maxLength={80}
        />
      </div>

      <div className={estilos.campo}>
        <label htmlFor="provincia">Provincia <span className={estilos.opcional}>(opcional)</span></label>
        <select id="provincia" className={estilos.input} value={provincia} onChange={(e) => setProvincia(e.target.value)}>
          <option value="">Cualquiera</option>
          {PROVINCIAS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      <SelectorRubros sugeridos={rubrosDefault} elegidos={rubros} onCambiar={setRubros} />

      <fieldset className={estilos.campo}>
        <legend>Resultados por rubro</legend>
        <div className={estilos.segmentos}>
          {[1, 2, 3].map((n) => (
            <label key={n} className={estilos.segmento}>
              <input type="radio" name="paginas" value={n} checked={paginas === n} onChange={() => setPaginas(n)} />
              <span>hasta {n * 20}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={estilos.opciones}>
        <label className={estilos.interruptor}>
          <input type="checkbox" role="switch" checked={soloCelular} onChange={(e) => setSoloCelular(e.target.checked)} />
          <span>Solo con celular confirmado</span>
        </label>
        <label className={estilos.interruptor}>
          <input type="checkbox" role="switch" checked={buscarIg} onChange={(e) => setBuscarIg(e.target.checked)} />
          <span>Buscar Instagram en la web del local</span>
        </label>
      </div>

      <div className={estilos.enviar}>
        <p className={estilos.costo}>
          Hasta <strong>{consultas}</strong> consultas a Google
          <span> · {rubros.length} rubros × {paginas} pág.</span>
        </p>

        {error && <p id="error-form" className={estilos.error} role="alert">{error}</p>}

        <button type="submit" className={estilos.boton} disabled={buscando}>
          {buscando ? <><span className={estilos.girando} aria-hidden="true" /> Buscando…</> : "Buscar locales"}
        </button>
      </div>
    </form>
  );
}

/*
RESUMEN
- Que hace: junta las opciones de busqueda con valores controlados (no se pierden ante un error).
- Recibe: rubrosDefault, buscando (bloquea el boton) y onBuscar(opciones).
- Depende de: SelectorRubros y Formulario.module.css.
*/
