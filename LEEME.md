# Buscador de locales gastronómicos

Escribís una ciudad y la app busca en Google Maps (Places API oficial) restaurantes, hamburgueserías, pizzerías y otros rubros. Muestra los resultados en una interfaz web y los descarga en Excel con:

nombre, rubro, ciudad, dirección, celular, link de WhatsApp, teléfono de Google, tipo de teléfono, Instagram, web, reseñas, calificación y link de Google Maps.

## 1. Conseguir la clave de Google (una sola vez)

1. Entrá a https://console.cloud.google.com/ y creá un proyecto.
2. Activá la facturación. Google pide una tarjeta aunque uses solo el crédito gratis.
3. En "APIs y servicios" > "Biblioteca", activá **Places API (New)**.
4. En "Credenciales" > "Crear credenciales" > "Clave de API".
5. Restringí la clave: en "Restricciones de API" elegí solo **Places API (New)**.
6. Copiá `.env.example` como `.env.local` y pegá tu clave:
   ```
   GOOGLE_MAPS_API_KEY=tu_clave
   ```

No compartas ni subas el archivo `.env.local` (ya está en `.gitignore`).

## 2. Usarlo desde el navegador

Necesitás Node.js 20 o más nuevo. La primera vez, desde esta carpeta:

```powershell
npm install
```

Después, cada vez que lo quieras usar:

```powershell
npm run dev
```

Abrí http://localhost:3000, escribí la ciudad, elegí rubros y tocá **Buscar locales**. Vas a ver el avance en vivo y podés cancelar (corta las consultas a Google). Al terminar:

- Filtrás por nombre, dirección, teléfono, rubro, "con celular", "con Instagram", "con web" o **"sin web"**.
- La tarjeta naranja **Sin web** filtra en un toque los locales sin página: tu lista para ofrecerles una. Sumá "Con celular" para quedarte con los que podés contactar por WhatsApp.
- **Descargar Excel** baja lo que ves filtrado. **Todo** baja la lista completa.
- El Excel trae la hoja "Locales" (encabezado fijo, filtros y links clickeables a WhatsApp, Instagram, web y Maps) y la hoja "Resumen" con totales por rubro.
- El último resultado queda guardado en el navegador, así no pagás otra búsqueda si recargás la página.

Si cambiás el `.env.local`, reiniciá `npm run dev`.

## 2.b Usarlo desde la consola

```powershell
node buscar-locales.mjs "Rosario"
```

Opciones:

| Opción | Para qué |
|---|---|
| `--provincia "Santa Fe"` | Evita confundir ciudades con el mismo nombre |
| `--rubros "pizzeria,sushi"` | Busca solo esos rubros (por defecto son 12) |
| `--paginas 1` | Menos resultados y menos consultas (de 1 a 3, cada página trae 20) |
| `--solo-celular` | Guarda solo locales con celular confirmado |
| `--sin-ig` | No entra a las webs para buscar el Instagram (más rápido) |
| `--csv` | Guarda CSV en vez de Excel |

Ejemplo:

```powershell
node buscar-locales.mjs "San Rafael" --provincia "Mendoza" --solo-celular
```

El archivo queda como `locales-rosario-AAAA-MM-DD.xlsx`. Los locales con más reseñas aparecen primero.

## 3. Costo

Cada página de resultados es una consulta del SKU **Text Search Enterprise**. Según la tabla de precios de Google: 1.000 consultas gratis por mes y después USD 35 cada 1.000. Revisá el precio vigente antes de usarlo.

Una ciudad con los 12 rubros y 3 páginas gasta hasta 36 consultas, así que entran unas 27 ciudades por mes gratis. Con `--paginas 1` gasta 12 por ciudad.

Te recomiendo poner un tope de gasto en Google Cloud ("Facturación" > "Presupuestos y alertas").

## Límites

- **Celular:** se marca así solo si Google lo muestra como celular argentino (+54 9 o 0XXX 15). Muchos locales cargan el celular sin el 15. Esos quedan como "fijo o sin confirmar": revisalos a mano antes de descartarlos.
- **Instagram:** Google no lo entrega. El script lo busca en la web del local, si tiene. Si no aparece, buscalo a mano.
- Google devuelve como máximo 60 resultados por rubro. En ciudades grandes, buscá por barrio, por ejemplo `"Palermo, Buenos Aires"`.

## SEO (si lo publicás)

La página ya trae título y descripción, canonical, Open Graph con imagen para WhatsApp y redes, schema.org (WebApplication), sitemap, robots, manifest e íconos. Mientras no definas `NEXT_PUBLIC_SITE_URL`, todo sale con **noindex** (Google no la muestra). Para indexarla, agregá en el hosting `NEXT_PUBLIC_SITE_URL=https://tu-dominio.com` y enviá `/sitemap.xml` en Search Console.

## Importante

Es una herramienta para usar en tu computadora. **No la publiques en internet tal como está:** no tiene login y cualquiera que entre gastaría tu crédito de Google.
