// src/app/api/excel/route.js
// Recibe los locales (filtrados o todos) y devuelve el archivo .xlsx para descargar.

import { crearExcel, nombreArchivo } from "@/lib/excel.mjs";
import { esquemaExcel, primerError } from "@/lib/esquemas";

export async function POST(req) {
  const r = esquemaExcel.safeParse(await req.json().catch(() => null));
  if (!r.success) return Response.json({ ok: false, error: primerError(r) }, { status: 400 });

  try {
    const archivo = await crearExcel(r.data);
    const nombre = nombreArchivo(r.data.ciudad);
    return new Response(archivo, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${nombre}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[excel]", e.message);
    return Response.json({ ok: false, error: "No se pudo generar el Excel" }, { status: 500 });
  }
}

/*
RESUMEN
- Que hace: valida las filas con Zod y genera el Excel en el servidor (el navegador no carga exceljs).
- Recibe: POST JSON { ciudad, consultas?, filas[] } (maximo 5000 filas).
- Depende de: lib/excel.mjs y lib/esquemas.js.
*/
