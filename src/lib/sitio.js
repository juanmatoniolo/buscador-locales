// src/lib/sitio.js
// Datos del sitio para SEO: nombre, textos, URL canonica y si se permite indexar.

export const SITIO = {
  nombre: "Buscador de locales",
  titulo: "Buscador de locales gastronómicos con WhatsApp, Instagram y Excel",
  descripcion:
    "Buscá restaurantes, pizzerías, cafeterías y más en cualquier ciudad de Argentina. Encontrá los locales sin página web, con celular, WhatsApp e Instagram, y descargá la lista en Excel.",
  color: "#b4441c",
  fondo: "#f8f5f0",
};

// URL publica (con dominio). Sin ella el sitio se considera local y no se indexa.
export const URL_SITIO = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const INDEXABLE = Boolean(process.env.NEXT_PUBLIC_SITE_URL);

/*
RESUMEN
- Que hace: centraliza nombre, textos SEO, colores de marca, URL canonica e indexacion.
- Recibe: NEXT_PUBLIC_SITE_URL (opcional). Si no esta, todo sale con noindex.
- Lo usan: layout.js, page.js, robots.js, sitemap.js, manifest.js y las imagenes OG/iconos.
*/
