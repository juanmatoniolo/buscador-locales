// src/app/page.js
// Pagina unica: encabezado, buscador interactivo y contenido SEO renderizado en el servidor.

import Buscador from "@/components/Buscador";
import Logo from "@/components/Logo";
import { RUBROS_DEFAULT } from "@/lib/buscador.mjs";
import { SITIO, URL_SITIO } from "@/lib/sitio";
import estilos from "./page.module.css";

const PASOS = [
  { titulo: "Elegí la ciudad y los rubros", texto: "Restaurantes, hamburgueserías, pizzerías, cafeterías, heladerías y los rubros que quieras sumar." },
  { titulo: "Filtrá los que no tienen web", texto: "Con un toque ves los locales sin página web, con celular confirmado o con Instagram." },
  { titulo: "Descargá la lista en Excel", texto: "Con links directos a WhatsApp, Instagram, web y Google Maps, listos para contactar." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITIO.nombre,
  description: SITIO.descripcion,
  url: `${URL_SITIO}/`,
  image: `${URL_SITIO}/opengraph-image`,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "es-AR",
  areaServed: { "@type": "Country", name: "Argentina" },
  featureList: [
    "Búsqueda de locales gastronómicos por ciudad",
    "Filtro de locales sin página web",
    "Detección de celular y link de WhatsApp",
    "Instagram del local",
    "Exportación a Excel",
  ],
};

export default function Inicio() {
  return (
    <div className={estilos.pagina}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className={estilos.encabezado}>
        <Logo tam={48} className={estilos.logo} />
        <div>
          <h1 className={estilos.titulo}>Buscador de locales gastronómicos</h1>
          <p className={estilos.bajada}>
            Encontrá restaurantes, pizzerías y más en cualquier ciudad, filtrá los que no tienen página web y descargá la lista en Excel con su WhatsApp e Instagram.
          </p>
        </div>
      </header>
      <main className={estilos.principal}>
        <Buscador rubrosDefault={RUBROS_DEFAULT} />

        <section className={estilos.pasos} aria-labelledby="como-funciona">
          <h2 id="como-funciona">Cómo funciona</h2>
          <ol>
            {PASOS.map((p) => (
              <li key={p.titulo}>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className={estilos.pie}>
        Datos de Google Places. Revisá a mano los teléfonos marcados como &quot;fijo o sin confirmar&quot;.
      </footer>
    </div>
  );
}

/*
RESUMEN
- Que hace: arma la pagina con encabezado y logo, el buscador, la seccion "Como funciona" (texto para SEO
  desde el servidor) y el JSON-LD WebApplication.
- Depende de: Buscador, Logo, lib/buscador.mjs, lib/sitio.js y page.module.css.
*/
