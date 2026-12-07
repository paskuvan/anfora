"use client";

import { useMemo, useSyncExternalStore } from "react";

// ---------- Tipos ----------

export const ZONAS = [
  { key: "pecho", label: "Pecho", ayuda: "Por la parte más prominente del busto, cinta horizontal." },
  { key: "cintura", label: "Cintura", ayuda: "En la parte más estrecha, sobre el ombligo, sin apretar el abdomen." },
  { key: "cadera", label: "Cadera", ayuda: "Por la parte más ancha de los glúteos, pies juntos." },
  { key: "muslo", label: "Muslo", ayuda: "Parte más ancha del muslo, justo bajo el glúteo." },
  { key: "brazo", label: "Brazo", ayuda: "Opcional. Punto medio entre hombro y codo, brazo relajado." },
  { key: "cuello", label: "Cuello", ayuda: "Opcional. Bajo la nuez, cinta horizontal." },
] as const;

export type Zona = (typeof ZONAS)[number]["key"];

export type Registro = {
  id: string;
  fecha: string; // YYYY-MM-DD
  peso?: number; // kg
  notas?: string;
} & Partial<Record<Zona, number>>;

export type Datos = {
  altura?: number; // cm
  registros: Registro[];
};

// ---------- Almacenamiento (localStorage) ----------

const CLAVE = "anfora:v1";
const EVENTO = "anfora:cambio";
const VACIO: Datos = { registros: [] };

function suscribir(cb: () => void) {
  window.addEventListener(EVENTO, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENTO, cb);
    window.removeEventListener("storage", cb);
  };
}

export function guardarDatos(datos: Datos) {
  const ordenados = [...datos.registros].sort((a, b) => a.fecha.localeCompare(b.fecha));
  localStorage.setItem(CLAVE, JSON.stringify({ ...datos, registros: ordenados }));
  window.dispatchEvent(new Event(EVENTO));
}

/** Devuelve los datos guardados, o null mientras no se ha leído el navegador. */
export function useDatos(): Datos | null {
  const crudo = useSyncExternalStore(
    suscribir,
    () => localStorage.getItem(CLAVE) ?? "",
    () => null,
  );
  return useMemo(() => {
    if (crudo === null) return null;
    if (!crudo) return VACIO;
    try {
      const d = JSON.parse(crudo) as Datos;
      return { altura: d.altura, registros: Array.isArray(d.registros) ? d.registros : [] };
    } catch {
      return VACIO;
    }
  }, [crudo]);
}

export function nuevoId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// ---------- Indicadores ----------

export type Indicador = {
  nombre: string;
  valor: number;
  formato: string;
  referencia: string;
  descripcion: string;
};

export function calcularIndicadores(r: Registro, altura?: number): Indicador[] {
  const out: Indicador[] = [];
  if (r.peso && altura) {
    const imc = r.peso / (altura / 100) ** 2;
    out.push({
      nombre: "IMC",
      valor: imc,
      formato: imc.toFixed(1),
      referencia: "OMS: 18,5–24,9",
      descripcion: "Peso / altura². No distingue músculo de grasa.",
    });
  }
  if (r.cintura && r.cadera) {
    const icc = r.cintura / r.cadera;
    out.push({
      nombre: "Cintura-cadera",
      valor: icc,
      formato: icc.toFixed(2),
      referencia: "OMS mujeres: < 0,85",
      descripcion: "Cómo se distribuye el volumen entre cintura y cadera.",
    });
  }
  if (r.cintura && altura) {
    const ica = r.cintura / altura;
    out.push({
      nombre: "Cintura-altura",
      valor: ica,
      formato: ica.toFixed(2),
      referencia: "Referencia común: < 0,50",
      descripcion: "La cintura idealmente mide menos de la mitad de tu altura.",
    });
    const rfm = 76 - 20 * (altura / r.cintura);
    out.push({
      nombre: "% grasa (RFM)",
      valor: rfm,
      formato: `${rfm.toFixed(0)} %`,
      referencia: "Estimación, no medición",
      descripcion: "Fórmula Relative Fat Mass: 76 − 20 × altura / cintura.",
    });
  }
  return out;
}

export function formatearFecha(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
