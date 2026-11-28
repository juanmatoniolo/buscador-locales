# Buscador de locales gastronómicos

Escribís una ciudad y el script busca en Google Maps (Places API oficial) restaurantes, hamburgueserías, pizzerías y otros rubros. Guarda una planilla CSV con:

nombre, rubro, ciudad, dirección, celular, link de WhatsApp, teléfono de Google, tipo de teléfono, Instagram, web, reseñas, calificación y link de Google Maps.

## 1. Conseguir la clave de Google (una sola vez)

1. Entrá a https://console.cloud.google.com/ y creá un proyecto.
2. Activá la facturación. Google pide una tarjeta aunque uses solo el crédito gratis.
3. En "APIs y servicios" > "Biblioteca", activá **Places API (New)**.
4. En "Credenciales" > "Crear credenciales" > "Clave de API".
5. Restringí la clave: en "Restricciones de API" elegí solo **Places API (New)**.
6. Copiá `.env.example` como `.env` y pegá tu clave:
   ```
   GOOGLE_MAPS_API_KEY=tu_clave
   ```

No compartas ni subas el archivo `.env`.

## 2. Usarlo

Necesitás Node.js 18 o más nuevo. Desde esta carpeta:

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

Ejemplo:

```powershell
node buscar-locales.mjs "San Rafael" --provincia "Mendoza" --solo-celular
```

El archivo queda como `locales-rosario-AAAA-MM-DD.csv` y abre directo en Excel. Los locales con más reseñas aparecen primero.

## 3. Costo

Cada página de resultados es una consulta del SKU **Text Search Enterprise**. Según la tabla de precios de Google: 1.000 consultas gratis por mes y después USD 35 cada 1.000. Revisá el precio vigente antes de usarlo.

Una ciudad con los 12 rubros y 3 páginas gasta hasta 36 consultas, así que entran unas 27 ciudades por mes gratis. Con `--paginas 1` gasta 12 por ciudad.

Te recomiendo poner un tope de gasto en Google Cloud ("Facturación" > "Presupuestos y alertas").

## Límites

- **Celular:** se marca así solo si Google lo muestra como celular argentino (+54 9 o 0XXX 15). Muchos locales cargan el celular sin el 15. Esos quedan como "fijo o sin confirmar": revisalos a mano antes de descartarlos.
- **Instagram:** Google no lo entrega. El script lo busca en la web del local, si tiene. Si no aparece, buscalo a mano.
- Google devuelve como máximo 60 resultados por rubro. En ciudades grandes, buscá por barrio, por ejemplo `"Palermo, Buenos Aires"`.
