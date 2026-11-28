// src/app/layout.js
// Layout raiz: idioma, fuente y metadata (herramienta interna, sin indexar).

import { Plus_Jakarta_Sans } from "next/font/google";
import { INDEXABLE, SITIO, URL_SITIO } from "@/lib/sitio";
import "./globals.css";

const fuente = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--fuente", display: "swap" });

export const metadata = {
  metadataBase: new URL(URL_SITIO),
  title: { default: SITIO.titulo, template: `%s | ${SITIO.nombre}` },
  description: SITIO.descripcion,
  applicationName: SITIO.nombre,
  alternates: { canonical: "/" },
  robots: INDEXABLE
    ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
    : { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/",
    siteName: SITIO.nombre,
    title: SITIO.titulo,
    description: SITIO.descripcion,
  },
  twitter: { card: "summary_large_image", title: SITIO.titulo, description: SITIO.descripcion },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f5f0" },
    { media: "(prefers-color-scheme: dark)", color: "#14110f" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-AR" className={fuente.variable}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

/*
RESUMEN
- Que hace: define html lang es-AR, la fuente Plus Jakarta Sans y la metadata SEO (canonical, Open Graph,
  Twitter). Indexa solo si hay NEXT_PUBLIC_SITE_URL; las imagenes OG e iconos salen de los archivos de app/.
- Recibe: children (las paginas).
- Depende de: next/font/google y globals.css.
*/
