// src/lib/logo.js
// Isotipo de la marca: pin de mapa con cubiertos y lupa. Una sola fuente para logo, iconos y OG.

export const LOGO = {
  fondo: "#b4441c",
  pin: "M32 9C22.6 9 15 16.4 15 25.6 15 38 32 54 32 54s17-16 17-28.4C49 16.4 41.4 9 32 9Z",
  // Tenedor y cuchillo dentro de la cabeza del pin.
  cubiertos: "M27 17v6.5a2.5 2.5 0 0 0 5 0V17M29.5 17v19M38 17c-2.3 1.3-3.2 4.4-3.2 8h3.2v11",
  // Lupa abajo a la derecha (buscar).
  lupaAro: { cx: 47, cy: 46, r: 6.5 },
  lupaMango: "M51.6 50.6 57 56",
};

/** SVG completo como texto, para iconos generados y la imagen OG. */
export function logoSvg({ tam = 64, redondeo = 16 } = {}) {
  const { fondo, pin, cubiertos, lupaAro, lupaMango } = LOGO;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="0 0 64 64">`
    + `<rect width="64" height="64" rx="${redondeo}" fill="${fondo}"/>`
    + `<path d="${pin}" fill="#fff"/>`
    + `<path d="${cubiertos}" fill="none" stroke="${fondo}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<circle cx="${lupaAro.cx}" cy="${lupaAro.cy}" r="${lupaAro.r}" fill="${fondo}" stroke="#fff" stroke-width="3"/>`
    + `<path d="${lupaMango}" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`
    + `</svg>`;
}

export const logoDataUri = (opciones) => `data:image/svg+xml;base64,${Buffer.from(logoSvg(opciones)).toString("base64")}`;

/*
RESUMEN
- Que hace: define el isotipo (trazos SVG) y lo exporta como texto o data URI.
- Lo usan: components/Logo.jsx, app/icon.svg (copia), apple-icon.js, opengraph-image.js y manifest.
*/
