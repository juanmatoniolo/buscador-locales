#!/usr/bin/env node
// buscar-locales.mjs
// Version de consola: busca locales gastronomicos de una ciudad y los guarda en Excel (o CSV).
// Uso: node buscar-locales.mjs "Rosario" [--provincia "Santa Fe"] [--rubros "pizzeria,sushi"]
//      [--paginas 1-3] [--solo-celular] [--sin-ig] [--csv]
// Requiere Node 20+ y GOOGLE_MAPS_API_KEY en el entorno o en un archivo .env junto al script.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buscarLocales, COLUMNAS, RUBROS_DEFAULT } from "./src/lib/buscador.mjs";
import { crearExcel, nombreArchivo } from "./src/lib/excel.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));

function leerClave() {
  if (process.env.GOOGLE_MAPS_API_KEY) return process.env.GOOGLE_MAPS_API_KEY.trim();
  for (const archivo of [".env.local", ".env"]) {
    const envPath = join(AQUI, archivo);
    if (!existsSync(envPath)) continue;
    for (const linea of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const m = linea.match(/^\s*GOOGLE_MAPS_API_KEY\s*=\s*"?([^"\s]+)"?\s*$/);
      if (m) return m[1];
    }
  }
  return null;
}

function leerArgs(argv) {
  const opts = { ciudad: null, provincia: "", rubros: RUBROS_DEFAULT, paginas: 3, soloCelular: false, buscarIg: true, csv: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--provincia") opts.provincia = argv[++i] ?? "";
    else if (a === "--rubros") opts.rubros = (argv[++i] ?? "").split(",").map((r) => r.trim()).filter(Boolean);
    else if (a === "--paginas") opts.paginas = Math.min(3, Math.max(1, parseInt(argv[++i], 10) || 3));
    else if (a === "--solo-celular") opts.soloCelular = true;
    else if (a === "--sin-ig") opts.buscarIg = false;
    else if (a === "--csv") opts.csv = true;
    else if (a === "--help" || a === "-h") opts.ayuda = true;
    else if (!a.startsWith("--") && !opts.ciudad) opts.ciudad = a;
  }
  return opts;
}

// CSV con ";" y BOM para Excel en espanol. Celdas que empiezan con = o @ se escapan (formulas).
function aCsv(filas) {
  const celda = (v) => {
    let s = String(v ?? "");
    if (/^[=@]/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lineas = [COLUMNAS.map((c) => c.clave).join(";")];
  for (const f of filas) lineas.push(COLUMNAS.map((c) => celda(f[c.clave])).join(";"));
  return "﻿" + lineas.join("\r\n") + "\r\n";
}

function mostrar(e) {
  if (e.tipo === "inicio") console.log(`Buscando en ${e.zona}: ${e.rubros} rubros, hasta ${e.maxConsultas} consultas a Google.`);
  else if (e.tipo === "pagina") console.log(`  ${e.rubro} pag ${e.pagina}: ${e.resultados} resultados, ${e.nuevos} nuevos`);
  else if (e.tipo === "aviso") console.error(`  ${e.mensaje}`);
  else if (e.tipo === "instagram" && e.hechas === 0) console.log(`Buscando Instagram en ${e.total} webs...`);
}

async function main() {
  const opts = leerArgs(process.argv.slice(2));
  if (opts.ayuda || !opts.ciudad) {
    console.log(`Uso: node buscar-locales.mjs "Ciudad" [opciones]

Opciones:
  --provincia "Santa Fe"     Ayuda a no confundir ciudades con el mismo nombre
  --rubros "pizzeria,sushi"  Rubros a buscar (por defecto ${RUBROS_DEFAULT.length} rubros gastronomicos)
  --paginas 1-3              Paginas de 20 resultados por rubro (defecto 3)
  --solo-celular             Guarda solo locales con celular confirmado
  --sin-ig                   No visita las webs para buscar el Instagram
  --csv                      Guarda CSV en vez de Excel`);
    process.exit(opts.ayuda ? 0 : 1);
  }

  const clave = leerClave();
  if (!clave) {
    console.error("Falta la clave. Crea un archivo .env junto al script con:\nGOOGLE_MAPS_API_KEY=tu_clave");
    process.exit(1);
  }

  const { filas, consultas } = await buscarLocales({ ...opts, clave, avisar: mostrar });
  const archivo = join(process.cwd(), nombreArchivo(opts.ciudad, opts.csv ? "csv" : "xlsx"));
  writeFileSync(archivo, opts.csv ? aCsv(filas) : await crearExcel({ ciudad: opts.ciudad, filas, consultas }));

  const celulares = filas.filter((f) => f.tipo_telefono === "celular").length;
  const conIg = filas.filter((f) => f.instagram).length;
  console.log(`\nListo: ${filas.length} locales (${celulares} con celular, ${conIg} con Instagram).`);
  console.log(`Consultas a Google: ${consultas} (se cobran como Text Search Enterprise).`);
  console.log(`Archivo: ${archivo}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
