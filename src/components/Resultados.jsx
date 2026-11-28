// src/components/Resultados.jsx
// Resumen, filtros, descarga a Excel y lista de locales.
"use client";

import { useMemo, useState } from "react";
import { descargarExcel, sinTildes } from "@/lib/cliente";
import TablaLocales from "./TablaLocales";
import estilos from "./Resultados.module.css";

const FILTROS = [
  { clave: "celular", texto: "Con celular", fn: (f) => f.tipo_telefono === "celular" },
  { clave: "instagram", texto: "Con Instagram", fn: (f) => f.instagram },
  { clave: "web", texto: "Con web", fn: (f) => f.web },
  { clave: "sinWeb", texto: "Sin web", fn: (f) => !f.web },
];

// Filtros que no pueden estar activos a la vez.
const OPUESTOS = { web: "sinWeb", sinWeb: "web" };

const ORDENES = {
  resenas: (a, b) => (Number(b.resenas) || 0) - (Number(a.resenas) || 0),
  calificacion: (a, b) => (Number(b.calificacion) || 0) - (Number(a.calificacion) || 0),
  nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
};

export default function Resultados({ resultado, onLimpiar }) {
  const { ciudad, filas, consultas, fecha } = resultado;
  const [texto, setTexto] = useState("");
  const [rubro, setRubro] = useState("");
  const [activos, setActivos] = useState([]);
  const [orden, setOrden] = useState("resenas");
  const [descarga, setDescarga] = useState({ cargando: false, error: "" });

  const rubros = useMemo(() => [...new Set(filas.map((f) => f.rubro))].sort(), [filas]);
  const visibles = useMemo(() => {
    const q = sinTildes(texto.trim());
    const digitos = texto.replace(/\D/g, "");
    return filas
      .filter((f) => !rubro || f.rubro === rubro)
      .filter((f) => activos.every((c) => FILTROS.find((x) => x.clave === c).fn(f)))
      .filter((f) => !q
        || sinTildes(`${f.nombre} ${f.direccion} ${f.instagram}`).includes(q)
        || (digitos.length >= 3 && f.telefono_google.replace(/\D/g, "").includes(digitos)))
      .sort(ORDENES[orden]);
  }, [filas, texto, rubro, activos, orden]);

  const filtrado = visibles.length !== filas.length;
  const cuenta = (fn) => filas.filter(fn).length;

  async function bajar(lista) {
    setDescarga({ cargando: true, error: "" });
    const r = await descargarExcel({ ciudad, filas: lista, consultas });
    setDescarga({ cargando: false, error: r.ok ? "" : r.error });
  }

  const alternar = (c) => setActivos((a) => (a.includes(c) ? a.filter((x) => x !== c) : [...a.filter((x) => x !== OPUESTOS[c]), c]));
  const sinWeb = activos.includes("sinWeb");

  return (
    <div className={estilos.contenedor}>
      <div className={estilos.cabecera}>
        <div>
          <h2 className={estilos.titulo}>{ciudad}</h2>
          <p className={estilos.fecha}>
            {new Date(fecha).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" })} · {consultas} consultas
          </p>
        </div>
        <div className={estilos.acciones}>
          <button type="button" className={estilos.botonExcel} onClick={() => bajar(visibles)} disabled={!visibles.length || descarga.cargando}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>
            {descarga.cargando ? "Generando…" : filtrado ? `Excel (${visibles.length} filtrados)` : "Descargar Excel"}
          </button>
          {filtrado && (
            <button type="button" className={estilos.botonSuave} onClick={() => bajar(filas)} disabled={descarga.cargando}>
              Todo ({filas.length})
            </button>
          )}
          <button type="button" className={estilos.botonSuave} onClick={onLimpiar}>Borrar</button>
        </div>
      </div>
      {descarga.error && <p className={estilos.error} role="alert">{descarga.error}</p>}

      <dl className={estilos.cifras}>
        <div><dt>Locales</dt><dd>{filas.length}</dd></div>
        <div><dt>Con celular</dt><dd>{cuenta((f) => f.tipo_telefono === "celular")}</dd></div>
        <div><dt>Con Instagram</dt><dd>{cuenta((f) => f.instagram)}</dd></div>
        <div className={estilos.oportunidad}>
          <dt>
            <button type="button" aria-pressed={sinWeb} onClick={() => alternar("sinWeb")}>
              Sin web <span>{sinWeb ? "· filtrando" : "· ver lista"}</span>
            </button>
          </dt>
          <dd>{cuenta((f) => !f.web)}</dd>
        </div>
      </dl>

      <div className={estilos.filtros}>
        <label className={estilos.buscar}>
          <span className="sr-only">Filtrar por nombre, dirección o teléfono</span>
          <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Filtrar por nombre, dirección o teléfono" />
        </label>
        <label>
          <span className="sr-only">Rubro</span>
          <select value={rubro} onChange={(e) => setRubro(e.target.value)}>
            <option value="">Todos los rubros</option>
            {rubros.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Ordenar por</span>
          <select value={orden} onChange={(e) => setOrden(e.target.value)}>
            <option value="resenas">Más reseñas</option>
            <option value="calificacion">Mejor calificación</option>
            <option value="nombre">Nombre A-Z</option>
          </select>
        </label>
        <div className={estilos.chips}>
          {FILTROS.map((f) => (
            <button key={f.clave} type="button" aria-pressed={activos.includes(f.clave)} onClick={() => alternar(f.clave)}>{f.texto}</button>
          ))}
        </div>
      </div>

      <p className={estilos.conteo} aria-live="polite">
        {filtrado ? `${visibles.length} de ${filas.length} locales` : `${filas.length} locales`}
      </p>
      <TablaLocales key={`${texto}|${rubro}|${activos.join()}|${orden}`} filas={visibles} />
    </div>
  );
}

/*
RESUMEN
- Que hace: muestra cifras, filtra sin tildes (texto, rubro, celular/IG/con o sin web), ordena y descarga en Excel
  lo filtrado o todo.
- Recibe: resultado { ciudad, filas, consultas, fecha } y onLimpiar.
- Depende de: TablaLocales, lib/cliente.js y Resultados.module.css.
*/
