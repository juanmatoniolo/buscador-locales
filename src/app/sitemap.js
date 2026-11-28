// src/app/sitemap.js
// sitemap.xml con la unica pagina publica.

import { URL_SITIO } from "@/lib/sitio";

export default function sitemap() {
  return [{ url: `${URL_SITIO}/`, lastModified: new Date(), changeFrequency: "monthly", priority: 1 }];
}
