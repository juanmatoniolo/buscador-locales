// src/app/api/buscar/route.js
// Ejecuta la busqueda y devuelve el progreso en vivo como NDJSON (un JSON por linea).

import { buscarLocales } from "@/lib/buscador.mjs";
import { esquemaBusqueda, primerError } from "@/lib/esquemas";

export const maxDuration = 300;

export async function POST(req) {
  const clave = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!clave || clave === "pega_tu_clave_aca") {
    return Response.json(
      { ok: false, error: "Falta la clave de Google. Copiá .env.example como .env, pegá GOOGLE_MAPS_API_KEY y reiniciá el servidor." },
      { status: 500 },
    );
  }

  const r = esquemaBusqueda.safeParse(await req.json().catch(() => null));
  if (!r.success) return Response.json({ ok: false, error: primerError(r) }, { status: 400 });

  const codificador = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const enviar = (evento) => {
        try { controller.enqueue(codificador.encode(JSON.stringify(evento) + "\n")); } catch { /* cliente cerrado */ }
      };
      try {
        const { filas, consultas } = await buscarLocales({ ...r.data, clave, avisar: enviar, signal: req.signal });
        enviar({ tipo: "fin", filas, consultas });
      } catch (e) {
        if (!req.signal.aborted) console.error("[buscar]", e.message);
        enviar({ tipo: "error", mensaje: e.message || "No se pudo completar la búsqueda" });
      } finally {
        try { controller.close(); } catch { /* ya cerrado */ }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

/*
RESUMEN
- Que hace: valida la busqueda, llama a Google Places y transmite cada paso al navegador.
  Si el usuario cancela, req.signal corta las consultas pendientes (no se gastan mas).
- Recibe: POST JSON { ciudad, provincia, rubros, paginas, soloCelular, buscarIg }.
- Depende de: lib/buscador.mjs, lib/esquemas.js y GOOGLE_MAPS_API_KEY (solo servidor).
*/
