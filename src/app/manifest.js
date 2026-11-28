// src/app/manifest.js
// Manifest para instalar la app en el celular o la compu.

import { SITIO } from "@/lib/sitio";

export default function manifest() {
  return {
    name: SITIO.nombre,
    short_name: "Locales",
    description: SITIO.descripcion,
    lang: "es-AR",
    start_url: "/",
    display: "standalone",
    background_color: SITIO.fondo,
    theme_color: SITIO.color,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
