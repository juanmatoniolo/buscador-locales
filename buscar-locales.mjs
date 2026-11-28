#!/usr/bin/env node
// Busca locales gastronomicos de una ciudad con Google Places API (New) y los guarda en CSV.
// Uso: node buscar-locales.mjs "Rosario" [--provincia "Santa Fe"] [--rubros "pizzeria,sushi"]
//      [--paginas 1-3] [--solo-celular] [--sin-ig]
// Requiere Node 18+ y GOOGLE_MAPS_API_KEY en el entorno o en un archivo .env junto al script.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.addressComponents",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.googleMapsUri",
  "places.businessStatus",
  "places.rating",
  "places.userRatingCount",
  "nextPageToken",
].join(",");

const RUBROS_DEFAULT = [
  "restaurante", "hamburgueseria", "pizzeria", "rotiseria", "parrilla",
  "cafeteria", "heladeria", "sushi", "empanadas", "cerveceria",
  "panaderia", "comida al paso",
];

// ---------- utilidades ----------

export function normalizar(txt = "") {
  return txt.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function leerClave() {
  if (process.env.GOOGLE_MAPS_API_KEY) return process.env.GOOGLE_MAPS_API_KEY.trim();
  const envPath = join(AQUI, ".env");
  if (existsSync(envPath)) {
    for (const linea of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = linea.match(/^\s*GOOGLE_MAPS_API_KEY\s*=\s*"?([^"\s]+)"?\s*$/);
      if (m) return m[1];
    }
  }
  return null;
}

function leerArgs(argv) {
  const opts = { ciudad: null, provincia: "", rubros: RUBROS_DEFAULT, paginas: 3, soloCelular: false, buscarIg: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--provincia") opts.provincia = argv[++i] ?? "";
    else if (a === "--rubros") opts.rubros = (argv[++i] ?? "").split(",").map((r) => r.trim()).filter(Boolean);
    else if (a === "--paginas") opts.paginas = Math.min(3, Math.max(1, parseInt(argv[++i], 10) || 3));
    else if (a === "--solo-celular") opts.soloCelular = true;
    else if (a === "--sin-ig") opts.buscarIg = false;
    else if (a === "--help" || a === "-h") opts.ayuda = true;
    else if (!a.startsWith("--") && !opts.ciudad) opts.ciudad = a;
  }
  return opts;
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- telefonos (Argentina) ----------
// Celular: formato internacional "+54 9 ..." o nacional con "15" despues de la caracteristica.
// Devuelve { tipo, whatsapp } donde whatsapp es 549 + caracteristica + numero (13 digitos).
export function clasificarTelefono(nacional = "", internacional = "") {
  const intl = internacional.replace(/\D/g, "");
  if (intl.startsWith("549") && intl.length === 13) return { tipo: "celular", whatsapp: intl };

  const m = nacional.trim().match(/^0(\d{2,4})[\s-]*15[\s-]*([\d\s-]+)$/);
  if (m) {
    const numero = `549${m[1]}${m[2].replace(/\D/g, "")}`;
    if (numero.length === 13) return { tipo: "celular", whatsapp: numero };
  }
  if (!nacional && !internacional) return { tipo: "sin telefono", whatsapp: "" };
  return { tipo: "fijo o sin confirmar", whatsapp: "" };
}

// ---------- instagram ----------

const IG_RESERVADAS = new Set(["p", "reel", "reels", "explore", "accounts", "stories", "tv", "about", "legal", "developer", "direct", "sharer", "share", "web"]);

export function extraerInstagram(texto = "") {
  const re = /instagram\.com\/([A-Za-z0-9_.]{1,30})/gi;
  let m;
  while ((m = re.exec(texto))) {
    const handle = m[1].replace(/\.+$/, "");
    if (handle && !IG_RESERVADAS.has(handle.toLowerCase())) return `https://www.instagram.com/${handle}`;
  }
  return "";
}

async function instagramDesdeWeb(url) {
  if (!url) return "";
  const directo = extraerInstagram(url);
  if (directo) return directo;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; buscador-locales/1.0)" },
    });
    if (!res.ok) return "";
    const html = (await res.text()).slice(0, 500_000);
    return extraerInstagram(html);
  } catch {
    return "";
  }
}

async function enParalelo(items, limite, fn) {
  let i = 0;
  const trabajadores = Array.from({ length: Math.min(limite, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(trabajadores);
}

// ---------- Google Places ----------

async function buscarPagina(clave, cuerpo) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": clave,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify(cuerpo),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || res.statusText;
    throw new Error(`Google Places respondio ${res.status}: ${msg}`);
  }
  return data;
}

function ciudadDelLugar(lugar) {
  const comps = lugar.addressComponents || [];
  const buscar = (tipo) => comps.find((c) => c.types?.includes(tipo))?.longText || "";
  return buscar("locality") || buscar("administrative_area_level_2") || "";
}

function perteneceACiudad(lugar, ciudad) {
  const c = normalizar(ciudad);
  return normalizar(ciudadDelLugar(lugar)).includes(c) || normalizar(lugar.formattedAddress).includes(c);
}

// ---------- CSV ----------

function celdaCsv(v) {
  const s = String(v ?? "");
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function aCsv(filas, columnas) {
  const lineas = [columnas.join(";")];
  for (const f of filas) lineas.push(columnas.map((c) => celdaCsv(f[c])).join(";"));
  return "﻿" + lineas.join("\r\n") + "\r\n"; // BOM y ";" para que Excel en espanol lo abra bien
}

// ---------- principal ----------

async function main() {
  const opts = leerArgs(process.argv.slice(2));
  if (opts.ayuda || !opts.ciudad) {
    console.log(`Uso: node buscar-locales.mjs "Ciudad" [opciones]

Opciones:
  --provincia "Santa Fe"     Ayuda a no confundir ciudades con el mismo nombre
  --rubros "pizzeria,sushi"  Rubros a buscar (por defecto ${RUBROS_DEFAULT.length} rubros gastronomicos)
  --paginas 1-3              Paginas de 20 resultados por rubro (defecto 3)
  --solo-celular             Guarda solo locales con celular confirmado
  --sin-ig                   No visita las webs para buscar el Instagram`);
    process.exit(opts.ayuda ? 0 : 1);
  }

  const clave = leerClave();
  if (!clave) {
    console.error("Falta la clave. Crea un archivo .env junto al script con:\nGOOGLE_MAPS_API_KEY=tu_clave");
    process.exit(1);
  }

  const zona = [opts.ciudad, opts.provincia, "Argentina"].filter(Boolean).join(", ");
  const maxConsultas = opts.rubros.length * opts.paginas;
  console.log(`Buscando en ${zona}: ${opts.rubros.length} rubros, hasta ${maxConsultas} consultas a Google.`);

  const lugares = new Map();
  let consultas = 0;

  for (const rubro of opts.rubros) {
    let token = "";
    for (let p = 0; p < opts.paginas; p++) {
      const cuerpo = { textQuery: `${rubro} en ${zona}`, languageCode: "es", regionCode: "AR", pageSize: 20 };
      if (token) cuerpo.pageToken = token;
      let data;
      try {
        data = await buscarPagina(clave, cuerpo);
        consultas++;
      } catch (e) {
        console.error(`  ${rubro}: ${e.message}`);
        if (/API key|PERMISSION_DENIED|403|401/i.test(e.message)) process.exit(1);
        break;
      }
      let nuevos = 0;
      for (const lugar of data.places || []) {
        if (lugar.businessStatus === "CLOSED_PERMANENTLY") continue;
        if (!perteneceACiudad(lugar, opts.ciudad)) continue;
        if (!lugares.has(lugar.id)) {
          lugares.set(lugar.id, { ...lugar, rubro });
          nuevos++;
        }
      }
      console.log(`  ${rubro} pag ${p + 1}: ${(data.places || []).length} resultados, ${nuevos} nuevos`);
      token = data.nextPageToken;
      if (!token) break;
      await esperar(1500);
    }
  }

  let filas = [...lugares.values()].map((l) => {
    const tel = clasificarTelefono(l.nationalPhoneNumber, l.internationalPhoneNumber);
    return {
      nombre: l.displayName?.text || "",
      rubro: l.rubro,
      ciudad: ciudadDelLugar(l) || opts.ciudad,
      direccion: l.formattedAddress || "",
      celular: tel.tipo === "celular" ? l.nationalPhoneNumber || l.internationalPhoneNumber : "",
      whatsapp: tel.whatsapp ? `https://wa.me/${tel.whatsapp}` : "",
      telefono_google: l.nationalPhoneNumber || l.internationalPhoneNumber || "",
      tipo_telefono: tel.tipo,
      instagram: "",
      web: l.websiteUri || "",
      resenas: l.userRatingCount ?? "",
      calificacion: l.rating ?? "",
      google_maps: l.googleMapsUri || "",
    };
  });

  if (opts.soloCelular) filas = filas.filter((f) => f.tipo_telefono === "celular");

  if (opts.buscarIg && filas.length) {
    const conWeb = filas.filter((f) => f.web);
    console.log(`Buscando Instagram en ${conWeb.length} webs...`);
    await enParalelo(conWeb, 5, async (f) => { f.instagram = await instagramDesdeWeb(f.web); });
  } else {
    for (const f of filas) f.instagram = extraerInstagram(f.web);
  }

  filas.sort((a, b) => (Number(b.resenas) || 0) - (Number(a.resenas) || 0));

  const columnas = ["nombre", "rubro", "ciudad", "direccion", "celular", "whatsapp", "telefono_google", "tipo_telefono", "instagram", "web", "resenas", "calificacion", "google_maps"];
  const fecha = new Date().toISOString().slice(0, 10);
  const archivo = join(process.cwd(), `locales-${normalizar(opts.ciudad).replace(/[^a-z0-9]+/g, "-")}-${fecha}.csv`);
  writeFileSync(archivo, aCsv(filas, columnas));

  const celulares = filas.filter((f) => f.tipo_telefono === "celular").length;
  const conIg = filas.filter((f) => f.instagram).length;
  console.log(`\nListo: ${filas.length} locales (${celulares} con celular, ${conIg} con Instagram).`);
  console.log(`Consultas a Google: ${consultas} (se cobran como Text Search Enterprise).`);
  console.log(`Archivo: ${archivo}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
