// src/components/Logo.jsx
// Isotipo de la marca en SVG (Server Component).

import { LOGO } from "@/lib/logo";

export default function Logo({ tam = 44, className }) {
  const { fondo, pin, cubiertos, lupaAro, lupaMango } = LOGO;
  return (
    <svg className={className} width={tam} height={tam} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill={fondo} />
      <path d={pin} fill="#fff" />
      <path d={cubiertos} fill="none" stroke={fondo} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lupaAro.cx} cy={lupaAro.cy} r={lupaAro.r} fill={fondo} stroke="#fff" strokeWidth="3" />
      <path d={lupaMango} stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/*
RESUMEN
- Que hace: dibuja el isotipo a partir de lib/logo.js.
- Recibe: tam (px) y className.
*/
