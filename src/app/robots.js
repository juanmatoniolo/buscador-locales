// src/app/robots.js
// robots.txt: sin dominio publico bloquea todo; con dominio deja indexar la portada, nunca /api.

import { INDEXABLE, URL_SITIO } from "@/lib/sitio";

export default function robots() {
  if (!INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${URL_SITIO}/sitemap.xml`,
    host: URL_SITIO,
  };
}
