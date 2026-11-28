// src/components/Progreso.jsx
// Tarjeta con el avance en vivo de la busqueda y boton para cancelar.
"use client";

import estilos from "./Progreso.module.css";

export default function Progreso({ progreso, onCancelar }) {
  const { totalRubros, indice, rubro, acumulados, consultas, maxConsultas, ig, avisos } = progreso;
  const enInstagram = Boolean(ig);
  const porcentaje = enInstagram
    ? 90 + (ig.total ? (ig.hechas / ig.total) * 10 : 10)
    : totalRubros ? ((indice + (rubro ? 1 : 0)) / totalRubros) * 90 : 0;

  return (
    <div className={estilos.tarjeta}>
      <div className={estilos.cabecera}>
        <div>
          <p className={estilos.etapa}>
            {enInstagram
              ? `Buscando Instagram en las webs (${ig.hechas} de ${ig.total})`
              : rubro
                ? <>Rubro <strong>{rubro}</strong> · {indice + 1} de {totalRubros}</>
                : "Conectando con Google…"}
          </p>
          <p className={estilos.detalle}>{acumulados} locales encontrados · {consultas} de hasta {maxConsultas || "…"} consultas</p>
        </div>
        <button type="button" className={estilos.cancelar} onClick={onCancelar}>Cancelar</button>
      </div>
      <div
        className={estilos.barra}
        role="progressbar"
        aria-label="Avance de la búsqueda"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(porcentaje)}
      >
        <span style={{ transform: `scaleX(${Math.min(1, porcentaje / 100)})` }} />
      </div>
      {avisos.length > 0 && (
        <ul className={estilos.avisos}>
          {avisos.map((a, i) => <li key={i}>{a}</li>)}
        </ul>
      )}
    </div>
  );
}

/*
RESUMEN
- Que hace: muestra rubro actual, locales acumulados, consultas usadas, barra de avance y avisos.
- Recibe: progreso (estado de Buscador) y onCancelar.
- Depende de: Progreso.module.css.
*/
