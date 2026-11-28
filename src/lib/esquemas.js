// src/lib/esquemas.js
// Validacion en el servidor de lo que llega desde el navegador.

import { z } from "zod";

export const esquemaBusqueda = z.object({
  ciudad: z.string().trim().min(2, "Escribí una ciudad").max(80, "La ciudad es muy larga"),
  provincia: z.string().trim().max(60).default(""),
  rubros: z
    .array(z.string().trim().min(2).max(40))
    .min(1, "Elegí al menos un rubro")
    .max(20, "Máximo 20 rubros por búsqueda"),
  paginas: z.number().int().min(1).max(3).default(3),
  soloCelular: z.boolean().default(false),
  buscarIg: z.boolean().default(true),
});

const texto = z.string().max(600).default("");
const numeroOVacio = z.union([z.number(), z.literal("")]).default("");

const esquemaFila = z.object({
  nombre: texto,
  rubro: texto,
  ciudad: texto,
  direccion: texto,
  celular: texto,
  whatsapp: texto,
  telefono_google: texto,
  tipo_telefono: texto,
  instagram: texto,
  web: z.string().max(2000).default(""),
  resenas: numeroOVacio,
  calificacion: numeroOVacio,
  google_maps: z.string().max(2000).default(""),
});

export const esquemaExcel = z.object({
  ciudad: z.string().trim().min(1).max(80),
  consultas: z.number().int().min(0).optional(),
  filas: z.array(esquemaFila).min(1, "No hay locales para exportar").max(5000),
});

/** Primer mensaje de error legible de un safeParse fallido. */
export function primerError(r) {
  const issue = r.error?.issues?.[0];
  return issue?.path?.length ? issue.message : "Datos inválidos";
}

/*
RESUMEN
- Que hace: define los esquemas Zod de la busqueda y de la exportacion a Excel.
- Recibe: el JSON que manda el navegador.
- Depende de: zod. Lo usan las rutas /api/buscar y /api/excel.
*/
