// src/lib/excel.mjs
// Arma el archivo .xlsx con la hoja "Locales" y una hoja "Resumen".

import ExcelJS from "exceljs";
import { COLUMNAS, normalizar } from "./buscador.mjs";

const COLOR_MARCA = "FFB4441C";
const COLOR_FONDO_PAR = "FFFBF6F0";

const esLink = (v) => typeof v === "string" && /^https?:\/\//i.test(v);

function textoDeLink(clave, url) {
  if (clave === "whatsapp") return url.replace("https://wa.me/", "+");
  if (clave === "instagram") return "@" + url.split("/").filter(Boolean).pop();
  if (clave === "google_maps") return "Ver en Maps";
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

function hojaLocales(libro, filas) {
  const hoja = libro.addWorksheet("Locales", { views: [{ state: "frozen", ySplit: 1 }] });
  hoja.columns = COLUMNAS.map((c) => ({ header: c.titulo, key: c.clave, width: c.ancho }));

  for (const f of filas) {
    const datos = {};
    for (const c of COLUMNAS) {
      const v = f[c.clave];
      if (c.link && esLink(v)) datos[c.clave] = { text: textoDeLink(c.clave, v), hyperlink: v };
      else if (c.numero) datos[c.clave] = v === "" || v == null ? null : Number(v);
      else datos[c.clave] = v ?? "";
    }
    hoja.addRow(datos);
  }

  const encabezado = hoja.getRow(1);
  encabezado.height = 22;
  encabezado.eachCell((celda) => {
    celda.font = { bold: true, color: { argb: "FFFFFFFF" } };
    celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_MARCA } };
    celda.alignment = { vertical: "middle" };
  });

  hoja.eachRow((fila, n) => {
    if (n === 1) return;
    if (n % 2 === 0) fila.eachCell({ includeEmpty: true }, (c) => {
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_FONDO_PAR } };
    });
    for (const c of COLUMNAS) {
      if (c.link && fila.getCell(c.clave).value?.hyperlink) {
        fila.getCell(c.clave).font = { color: { argb: "FF1D4ED8" }, underline: true };
      }
    }
  });

  hoja.getColumn("calificacion").numFmt = "0.0";
  hoja.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNAS.length } };
}

function hojaResumen(libro, { ciudad, filas, consultas }) {
  const hoja = libro.addWorksheet("Resumen");
  hoja.columns = [{ width: 28 }, { width: 14 }];
  const cuenta = (fn) => filas.filter(fn).length;
  const filasResumen = [
    ["Ciudad", ciudad],
    ["Fecha", new Date().toLocaleDateString("es-AR")],
    ["Locales", filas.length],
    ["Con celular", cuenta((f) => f.tipo_telefono === "celular")],
    ["Con Instagram", cuenta((f) => f.instagram)],
    ["Con web", cuenta((f) => f.web)],
    ["Sin web", cuenta((f) => !f.web)],
  ];
  if (consultas != null) filasResumen.push(["Consultas a Google", consultas]);
  filasResumen.push([], ["Rubro", "Locales"]);
  const porRubro = new Map();
  for (const f of filas) porRubro.set(f.rubro, (porRubro.get(f.rubro) || 0) + 1);
  for (const [rubro, n] of [...porRubro].sort((a, b) => b[1] - a[1])) filasResumen.push([rubro, n]);

  for (const fila of filasResumen) hoja.addRow(fila);
  hoja.getColumn(1).font = { bold: true };
  const titulo = hoja.getRow(filasResumen.findIndex((f) => f[0] === "Rubro") + 1);
  titulo.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_MARCA } };
  });
}

/** Devuelve el .xlsx como Buffer. */
export async function crearExcel({ ciudad, filas, consultas }) {
  const libro = new ExcelJS.Workbook();
  libro.creator = "Buscador de locales";
  libro.created = new Date();
  hojaLocales(libro, filas);
  hojaResumen(libro, { ciudad, filas, consultas });
  return Buffer.from(await libro.xlsx.writeBuffer());
}

export function nombreArchivo(ciudad, extension = "xlsx") {
  const slug = normalizar(ciudad).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ciudad";
  return `locales-${slug}-${new Date().toISOString().slice(0, 10)}.${extension}`;
}

/*
RESUMEN
- Que hace: genera la planilla Excel con encabezado de color, fila fija, autofiltro, links clickeables
  y una hoja de resumen por rubro.
- Recibe: ciudad, filas (formato de buscador.mjs) y, opcional, cantidad de consultas.
- Depende de: exceljs y COLUMNAS de buscador.mjs. Lo usan /api/excel y el script de consola.
*/
