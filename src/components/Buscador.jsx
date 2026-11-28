// src/components/Buscador.jsx
// Orquesta la busqueda: formulario, progreso en vivo y resultados (guardados en el navegador).
"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { leerEventos } from "@/lib/cliente";
import Formulario from "./Formulario";
import Progreso from "./Progreso";
import Resultados from "./Resultados";
import estilos from "./Buscador.module.css";

const CLAVE = "buscador-locales:ultimo";
const EVENTO = "buscador-locales:guardado";

function suscribir(aviso) {
  window.addEventListener("storage", aviso);
  window.addEventListener(EVENTO, aviso);
  return () => {
    window.removeEventListener("storage", aviso);
    window.removeEventListener(EVENTO, aviso);
  };
}

function guardar(valor) {
  try {
    if (valor) localStorage.setItem(CLAVE, JSON.stringify(valor));
    else localStorage.removeItem(CLAVE);
  } catch { /* sin espacio: queda solo en memoria */ }
  window.dispatchEvent(new Event(EVENTO));
}

const PROGRESO_VACIO = { totalRubros: 0, indice: 0, rubro: "", acumulados: 0, consultas: 0, maxConsultas: 0, ig: null, avisos: [] };

export default function Buscador({ rubrosDefault }) {
  const crudo = useSyncExternalStore(suscribir, () => localStorage.getItem(CLAVE), () => null);
  const guardado = useMemo(() => {
    try { return crudo ? JSON.parse(crudo) : null; } catch { return null; }
  }, [crudo]);

  const [enMemoria, setEnMemoria] = useState(null);
  const [fase, setFase] = useState("inicial");
  const [progreso, setProgreso] = useState(PROGRESO_VACIO);
  const [error, setError] = useState("");
  const control = useRef(null);
  const lateral = useRef(null);
  const [formVisible, setFormVisible] = useState(true);
  const resultado = enMemoria ?? guardado;

  // Avisa si el formulario quedo fuera de pantalla (en celular, al bajar por los resultados).
  useEffect(() => {
    const el = lateral.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { rootMargin: "0px 0px -40% 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function irAlFormulario() {
    lateral.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    lateral.current?.querySelector("#ciudad")?.focus({ preventScroll: true });
  }

  function alEvento(e, ciudad) {
    if (e.tipo === "inicio") setProgreso((p) => ({ ...p, totalRubros: e.rubros, maxConsultas: e.maxConsultas }));
    else if (e.tipo === "pagina") setProgreso((p) => ({ ...p, rubro: e.rubro, indice: e.indice, acumulados: e.acumulados, consultas: e.consultas }));
    else if (e.tipo === "aviso") setProgreso((p) => ({ ...p, avisos: [...p.avisos, e.mensaje] }));
    else if (e.tipo === "instagram") setProgreso((p) => ({ ...p, ig: { hechas: e.hechas, total: e.total } }));
    else if (e.tipo === "error") throw new Error(e.mensaje);
    else if (e.tipo === "fin") {
      const nuevo = { ciudad, filas: e.filas, consultas: e.consultas, fecha: new Date().toISOString() };
      setEnMemoria(nuevo);
      guardar(nuevo);
      setFase("listo");
    }
  }

  async function buscar(opciones) {
    control.current?.abort();
    const ac = new AbortController();
    control.current = ac;
    setFase("buscando");
    setError("");
    setProgreso({ ...PROGRESO_VACIO, totalRubros: opciones.rubros.length });
    try {
      const res = await fetch("/api/buscar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opciones),
        signal: ac.signal,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `El servidor respondió ${res.status}`);
      }
      let terminado = false;
      await leerEventos(res, (e) => {
        alEvento(e, opciones.ciudad);
        if (e.tipo === "fin") terminado = true;
      });
      if (!terminado) throw new Error("La conexión se cortó antes de terminar. Probá de nuevo.");
    } catch (e) {
      if (ac.signal.aborted) { setFase("inicial"); return; }
      setError(e.message || "No se pudo completar la búsqueda");
      setFase("error");
    }
  }

  function limpiar() {
    setEnMemoria(null);
    guardar(null);
    setFase("inicial");
  }

  const buscando = fase === "buscando";
  return (
    <div className={estilos.grilla}>
      <aside ref={lateral} className={estilos.lateral}>
        <Formulario rubrosDefault={rubrosDefault} buscando={buscando} onBuscar={buscar} />
      </aside>
      <section className={estilos.contenido} aria-live="polite">
        {buscando && <Progreso progreso={progreso} onCancelar={() => control.current?.abort()} />}
        {fase === "error" && (
          <div className={estilos.error} role="alert">
            <strong>No se pudo buscar.</strong> {error}
          </div>
        )}
        {resultado ? (
          <Resultados key={resultado.fecha} resultado={resultado} onLimpiar={limpiar} />
        ) : (
          !buscando && <Vacio />
        )}
      </section>
      {resultado && !formVisible && (
        <button type="button" className={estilos.irABuscar} onClick={irAlFormulario}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          Nueva búsqueda
        </button>
      )}
    </div>
  );
}

function Vacio() {
  return (
    <div className={estilos.vacio}>
      <h2>Empezá por una ciudad</h2>
      <p>Elegí los rubros y tocá <strong>Buscar locales</strong>. Vas a ver el avance en vivo y al final podés descargar todo en Excel.</p>
      <ol>
        <li>Una búsqueda con 12 rubros y 3 páginas usa hasta 36 consultas a Google.</li>
        <li>El último resultado queda guardado en este navegador.</li>
      </ol>
    </div>
  );
}

/*
RESUMEN
- Que hace: maneja las fases (inicial, buscando, listo, error), lee el progreso en vivo de /api/buscar,
  permite cancelar (corta las consultas en el servidor), muestra un boton flotante para volver al
  formulario en celular y guarda el ultimo resultado en localStorage.
- Recibe: rubrosDefault (lista de rubros sugeridos).
- Depende de: Formulario, Progreso, Resultados y lib/cliente.js.
*/
