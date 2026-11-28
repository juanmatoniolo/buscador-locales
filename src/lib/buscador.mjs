// src/lib/buscador.mjs
// Logica de busqueda compartida por la web (route handler) y el script de consola.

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

export const RUBROS_DEFAULT = [
  "restaurante", "hamburgueseria", "pizzeria", "rotiseria", "parrilla",
  "cafeteria", "heladeria", "sushi", "empanadas", "cerveceria",
  "panaderia", "comida al paso",
];

/** Columnas de la planilla, en orden. */
export const COLUMNAS = [
  { clave: "nombre", titulo: "Nombre", ancho: 32 },
  { clave: "rubro", titulo: "Rubro", ancho: 16 },
  { clave: "ciudad", titulo: "Ciudad", ancho: 18 },
  { clave: "direccion", titulo: "Dirección", ancho: 42 },
  { clave: "celular", titulo: "Celular", ancho: 18 },
  { clave: "whatsapp", titulo: "WhatsApp", ancho: 30, link: true },
  { clave: "telefono_google", titulo: "Teléfono Google", ancho: 18 },
  { clave: "tipo_telefono", titulo: "Tipo de teléfono", ancho: 20 },
  { clave: "instagram", titulo: "Instagram", ancho: 36, link: true },
  { clave: "web", titulo: "Web", ancho: 36, link: true },
  { clave: "resenas", titulo: "Reseñas", ancho: 10, numero: true },
  { clave: "calificacion", titulo: "Calificación", ancho: 12, numero: true },
  { clave: "google_maps", titulo: "Google Maps", ancho: 36, link: true },
];

export const PAUSA_ENTRE_PAGINAS_MS = 1500;

// ---------- utilidades ----------

export function normalizar(txt = "") {
  return String(txt).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function esperar(ms, signal) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(t); reject(new Error("Búsqueda cancelada")); }, { once: true });
  });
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

// Evita que una web cargada en Google haga que el servidor consulte la red interna.
function esUrlPublica(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h.startsWith("[")) return false;
    if (/^(0|10|127)\./.test(h) || /^169\.254\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) return false;
    return true;
  } catch {
    return false;
  }
}

async function instagramDesdeWeb(url, signal) {
  if (!url) return "";
  const directo = extraerInstagram(url);
  if (directo) return directo;
  let actual = url;
  try {
    for (let saltos = 0; saltos < 4; saltos++) {
      if (!esUrlPublica(actual)) return "";
      const res = await fetch(actual, {
        signal: AbortSignal.any([AbortSignal.timeout(8000), ...(signal ? [signal] : [])]),
        redirect: "manual",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; buscador-locales/1.0)" },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        actual = new URL(res.headers.get("location"), actual).href;
        continue;
      }
      if (!res.ok) return "";
      const html = (await res.text()).slice(0, 500_000);
      return extraerInstagram(html);
    }
  } catch {
    return "";
  }
  return "";
}

// ---------- Google Places ----------

async function buscarPagina(clave, cuerpo, signal) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    signal,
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
    const error = new Error(`Google Places respondió ${res.status}: ${msg}`);
    error.fatal = res.status === 400 || res.status === 401 || res.status === 403 || res.status === 429;
    throw error;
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

function aFila(l, ciudad) {
  const tel = clasificarTelefono(l.nationalPhoneNumber, l.internationalPhoneNumber);
  return {
    id: l.id,
    nombre: l.displayName?.text || "",
    rubro: l.rubro,
    ciudad: ciudadDelLugar(l) || ciudad,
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
}

/**
 * Busca locales en una ciudad. Avisa el progreso con `avisar(evento)`.
 * Eventos: { tipo: "inicio" | "pagina" | "aviso" | "instagram", ... }
 * @returns {Promise<{ filas: object[], consultas: number }>}
 */
export async function buscarLocales({
  clave, ciudad, provincia = "", rubros = RUBROS_DEFAULT, paginas = 3,
  soloCelular = false, buscarIg = true, avisar = () => {}, signal,
}) {
  const zona = [ciudad, provincia, "Argentina"].filter(Boolean).join(", ");
  const lugares = new Map();
  let consultas = 0;
  avisar({ tipo: "inicio", zona, rubros: rubros.length, maxConsultas: rubros.length * paginas });

  for (const [indice, rubro] of rubros.entries()) {
    let token = "";
    for (let p = 0; p < paginas; p++) {
      if (signal?.aborted) throw new Error("Búsqueda cancelada");
      const cuerpo = { textQuery: `${rubro} en ${zona}`, languageCode: "es", regionCode: "AR", pageSize: 20 };
      if (token) cuerpo.pageToken = token;
      let data;
      try {
        data = await buscarPagina(clave, cuerpo, signal);
        consultas++;
      } catch (e) {
        if (e.fatal || signal?.aborted) throw e;
        avisar({ tipo: "aviso", mensaje: `${rubro}: ${e.message}` });
        break;
      }
      let nuevos = 0;
      for (const lugar of data.places || []) {
        if (lugar.businessStatus === "CLOSED_PERMANENTLY") continue;
        if (!perteneceACiudad(lugar, ciudad)) continue;
        if (!lugares.has(lugar.id)) {
          lugares.set(lugar.id, { ...lugar, rubro });
          nuevos++;
        }
      }
      avisar({
        tipo: "pagina", rubro, pagina: p + 1, indice, totalRubros: rubros.length,
        resultados: (data.places || []).length, nuevos, acumulados: lugares.size, consultas,
      });
      token = data.nextPageToken;
      if (!token) break;
      await esperar(PAUSA_ENTRE_PAGINAS_MS, signal);
    }
  }

  let filas = [...lugares.values()].map((l) => aFila(l, ciudad));
  if (soloCelular) filas = filas.filter((f) => f.tipo_telefono === "celular");

  if (buscarIg && filas.length) {
    const conWeb = filas.filter((f) => f.web);
    let hechas = 0;
    avisar({ tipo: "instagram", hechas, total: conWeb.length });
    await enParalelo(conWeb, 5, async (f) => {
      f.instagram = await instagramDesdeWeb(f.web, signal);
      avisar({ tipo: "instagram", hechas: ++hechas, total: conWeb.length });
    });
  } else {
    for (const f of filas) f.instagram = extraerInstagram(f.web);
  }

  filas.sort((a, b) => (Number(b.resenas) || 0) - (Number(a.resenas) || 0));
  return { filas, consultas };
}

/*
RESUMEN
- Que hace: consulta Google Places (Text Search New) por rubro y pagina, filtra cerrados y otras
  ciudades, clasifica celulares argentinos, arma links de WhatsApp y busca el Instagram en la web.
- Recibe: clave de API, ciudad, provincia, rubros, paginas (1 a 3), filtros y un callback de progreso.
- Depende de: fetch nativo (Node 20+). Sin dependencias externas, asi lo usa tambien el script de consola.
*/
