// src/components/TablaLocales.jsx
// Tabla de locales: en celular se ve como tarjetas, desde 1024 px como tabla.
"use client";

import { useState } from "react";
import estilos from "./TablaLocales.module.css";

const POR_TANDA = 60;

const Icono = ({ d }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const IC = {
  wa: "M3 21l1.6-4.6A8.5 8.5 0 1 1 7.7 19.5L3 21Z",
  ig: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5h.01",
  web: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  mapa: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
};

function Enlace({ href, etiqueta, icono, clase }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${estilos.enlace} ${clase || ""}`} aria-label={etiqueta} title={etiqueta}>
      <Icono d={icono} />
    </a>
  );
}

export default function TablaLocales({ filas }) {
  const [limite, setLimite] = useState(POR_TANDA);
  if (!filas.length) {
    return <p className={estilos.vacio}>Ningún local coincide con los filtros.</p>;
  }
  const mostradas = filas.slice(0, limite);

  return (
    <>
      <table className={estilos.tabla}>
        <thead>
          <tr>
            <th scope="col">Local</th>
            <th scope="col">Teléfono</th>
            <th scope="col">Calificación</th>
            <th scope="col"><span className="sr-only">Enlaces</span></th>
          </tr>
        </thead>
        <tbody>
          {mostradas.map((f) => (
            <tr key={f.id || `${f.nombre}-${f.direccion}`}>
              <td className={estilos.local}>
                <span className={estilos.nombre}>{f.nombre}</span>
                <span className={estilos.rubro}>{f.rubro}</span>
                <span className={estilos.direccion}>{f.direccion || "–"}</span>
              </td>
              <td className={estilos.telefono}>
                <span>{f.telefono_google || "–"}</span>
                <span className={f.tipo_telefono === "celular" ? estilos.badgeOk : estilos.badge}>{f.tipo_telefono}</span>
              </td>
              <td className={estilos.rating}>
                {f.calificacion !== "" ? (
                  <>
                    <span className={estilos.estrella} aria-hidden="true">★</span>
                    <strong>{Number(f.calificacion).toFixed(1)}</strong>
                    <span className={estilos.resenas}>({f.resenas || 0})</span>
                  </>
                ) : <span className={estilos.resenas}>Sin reseñas</span>}
              </td>
              <td className={estilos.enlaces}>
                <Enlace href={f.whatsapp} etiqueta={`WhatsApp de ${f.nombre}`} icono={IC.wa} clase={estilos.wa} />
                <Enlace href={f.instagram} etiqueta={`Instagram de ${f.nombre}`} icono={IC.ig} />
                <Enlace href={f.web} etiqueta={`Web de ${f.nombre}`} icono={IC.web} />
                <Enlace href={f.google_maps} etiqueta={`${f.nombre} en Google Maps`} icono={IC.mapa} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {limite < filas.length && (
        <button type="button" className={estilos.mas} onClick={() => setLimite((l) => l + POR_TANDA)}>
          Ver {Math.min(POR_TANDA, filas.length - limite)} más ({filas.length - limite} restantes)
        </button>
      )}
    </>
  );
}

/*
RESUMEN
- Que hace: lista los locales con nombre, rubro, direccion, telefono (badge celular), calificacion y
  enlaces a WhatsApp, Instagram, web y Maps. Muestra de a 60 para no cargar el DOM.
- Recibe: filas ya filtradas y ordenadas.
- Depende de: TablaLocales.module.css.
*/
