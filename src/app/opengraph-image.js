// src/app/opengraph-image.js
// Imagen para compartir en redes y WhatsApp (1200x630), generada en el build.

import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/logo";
import { SITIO } from "@/lib/sitio";

export const alt = SITIO.titulo;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PUNTOS = ["Locales sin página web", "Celular y WhatsApp", "Instagram", "Descarga en Excel"];

export default function ImagenOG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: SITIO.fondo, color: "#1f1a17" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image */}
          <img src={logoDataUri({ tam: 112 })} width={112} height={112} alt="" />
          <div style={{ fontSize: 44, fontWeight: 700 }}>{SITIO.nombre}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>
            Encontrá los locales gastronómicos de tu ciudad
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {PUNTOS.map((p, i) => (
              <div key={p} style={{ display: "flex", padding: "12px 24px", borderRadius: 999, fontSize: 28, fontWeight: 600, background: i === 0 ? SITIO.color : "#fff", color: i === 0 ? "#fff" : "#1f1a17", border: `2px solid ${i === 0 ? SITIO.color : "#e6ded3"}` }}>
                {p}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}

/*
RESUMEN
- Que hace: arma la imagen Open Graph con logo, titular y beneficios. Estatica (se genera en el build).
- Depende de: next/og, lib/logo.js y lib/sitio.js.
*/
