// src/lib/cliente.js
// Ayudas del navegador: leer el progreso NDJSON, descargar el Excel y filtrar sin tildes.

/** Lee una respuesta NDJSON y llama a onEvento por cada linea. */
export async function leerEventos(respuesta, onEvento) {
  const lector = respuesta.body.getReader();
  const decodificador = new TextDecoder();
  let resto = "";
  for (;;) {
    const { value, done } = await lector.read();
    if (done) break;
    resto += decodificador.decode(value, { stream: true });
    const lineas = resto.split("\n");
    resto = lineas.pop();
    for (const linea of lineas) if (linea.trim()) onEvento(JSON.parse(linea));
  }
  if (resto.trim()) onEvento(JSON.parse(resto));
}

/** Pide el Excel al servidor y lo descarga. Devuelve { ok, error? }. */
export async function descargarExcel({ ciudad, filas, consultas }) {
  try {
    const res = await fetch("/api/excel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ciudad, filas, consultas }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data.error || "No se pudo generar el Excel" };
    }
    const nombre = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] || "locales.xlsx";
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true };
  } catch {
    return { ok: false, error: "Sin conexión con el servidor" };
  }
}

export const sinTildes = (t = "") => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/*
RESUMEN
- Que hace: utilidades del lado del navegador para el buscador.
- Recibe: la Response de /api/buscar, o las filas a exportar.
- Depende de: fetch, TextDecoder y Blob del navegador.
*/
