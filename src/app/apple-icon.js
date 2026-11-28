// src/app/apple-icon.js
// Icono para iPhone/iPad (180x180 PNG) generado desde el isotipo.

import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  // iOS redondea solo las esquinas: el fondo va a sangre (sin redondeo propio).
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse no usa next/image
    <img src={logoDataUri({ tam: 180, redondeo: 0 })} width={180} height={180} alt="" />,
    size,
  );
}

/*
RESUMEN
- Que hace: genera en el build el apple-touch-icon a partir de lib/logo.js.
*/
