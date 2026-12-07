"use client";

import { useRef, useState } from "react";
import { CAMPOS, hoyISO, type Metas, type Registro } from "@/lib/medidas";

type Respaldo = {
  app: "anfora";
  version: 2;
  exportado: string;
  altura?: number;
  frecuenciaDias?: number;
  metas?: Metas;
  registros: Registro[];
};

function descargar(contenido: string, nombre: string, tipo: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** CSV con ";" y coma decimal, para que Excel en español lo abra directo en columnas. */
function aCSV(registros: Registro[]) {
  const celda = (v: string) => (/[;"\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
  const encabezado = ["Fecha", ...CAMPOS.map((c) => `${c.label} (${c.unidad})`), "Notas"];
  const filas = registros.map((r) => [
    r.fecha,
    ...CAMPOS.map((c) => (r[c.key] !== undefined ? String(r[c.key]).replace(".", ",") : "")),
    celda(r.notas ?? ""),
  ]);
  return "﻿" + [encabezado, ...filas].map((f) => f.join(";")).join("\r\n");
}

function esRegistroValido(r: unknown): r is Registro {
  return typeof r === "object" && r !== null && /^\d{4}-\d{2}-\d{2}$/.test(String((r as Registro).fecha));
}

export default function Respaldo({
  registros,
  altura,
  frecuenciaDias,
  metas,
  onRestaurar,
}: {
  registros: Registro[];
  altura?: number;
  frecuenciaDias: number;
  metas: Metas;
  onRestaurar: (registros: Registro[], altura?: number, metas?: Metas) => Promise<void>;
}) {
  const archivo = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState("");
  const [restaurando, setRestaurando] = useState(false);
  const hoy = hoyISO();

  function descargarJSON() {
    const datos: Respaldo = {
      app: "anfora",
      version: 2,
      exportado: new Date().toISOString(),
      altura,
      frecuenciaDias,
      metas,
      registros: registros.map((r) => {
        const copia: Partial<Registro> = { ...r };
        delete copia.id; // sin ids internos
        return copia as Registro;
      }),
    };
    descargar(JSON.stringify(datos, null, 2), `anfora-respaldo-${hoy}.json`, "application/json");
    setMensaje("Respaldo descargado. Guárdalo en Drive o en tu computador.");
  }

  async function restaurar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setMensaje("");
    try {
      const d = JSON.parse(await f.text()) as Partial<Respaldo>;
      if (!Array.isArray(d.registros)) throw new Error("formato");
      const validos = d.registros.filter(esRegistroValido);
      const existentes = new Set(registros.map((r) => r.fecha));
      const nuevos = validos.filter((r) => !existentes.has(r.fecha));
      const repetidos = validos.length - nuevos.length;
      if (!nuevos.length && !Object.keys(d.metas ?? {}).length) {
        setMensaje("Todas las mediciones de ese respaldo ya están en tu cuenta. No hay nada que restaurar.");
        return;
      }
      const resumen =
        (nuevos.length === 1 ? "Se agregará 1 medición" : `Se agregarán ${nuevos.length} mediciones`) +
        (repetidos ? ` (se ${repetidos === 1 ? "omite 1" : `omiten ${repetidos}`} con fechas que ya tienes)` : "") +
        ". Tus datos actuales no se borran. ¿Continuar?";
      if (!confirm(resumen)) return;
      setRestaurando(true);
      await onRestaurar(nuevos, d.altura, d.metas);
      setMensaje(nuevos.length === 1 ? "¡Listo! Se restauró 1 medición." : `¡Listo! Se restauraron ${nuevos.length} mediciones.`);
    } catch (err) {
      setMensaje(
        (err as Error).message === "formato"
          ? "Ese archivo no es un respaldo de Ánfora."
          : `No se pudo restaurar: ${(err as Error).message}`,
      );
    } finally {
      setRestaurando(false);
    }
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-stone-600">
        Descarga una copia de tus mediciones después de cada registro y guárdala en Drive o en tu computador.
        {registros.length > 0 && (
          <span className="text-stone-400">
            {" "}
            Tienes {registros.length} {registros.length === 1 ? "medición" : "mediciones"} guardadas.
          </span>
        )}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => {
            descargar(aCSV(registros), `anfora-mediciones-${hoy}.csv`, "text/csv;charset=utf-8");
            setMensaje("Planilla descargada. Ábrela con Excel o Google Sheets.");
          }}
          disabled={!registros.length}
          className="rounded-lg bg-arcilla-600 px-4 py-2 text-sm font-medium text-white hover:bg-arcilla-700 disabled:opacity-50"
        >
          📊 Descargar planilla (Excel)
        </button>
        <button
          onClick={descargarJSON}
          disabled={!registros.length}
          className="rounded-lg border border-arcilla-200 bg-white px-4 py-2 text-sm font-medium text-arcilla-800 hover:bg-arcilla-50 disabled:opacity-50"
        >
          💾 Descargar respaldo completo
        </button>
        <button
          onClick={() => archivo.current?.click()}
          disabled={restaurando}
          className="px-2 py-2 text-sm text-arcilla-700 underline disabled:opacity-50"
        >
          {restaurando ? "Restaurando…" : "Restaurar desde respaldo"}
        </button>
        <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={restaurar} />
      </div>
      {mensaje && (
        <p className="rounded-lg bg-arcilla-50 px-3 py-2 text-sm text-arcilla-900" role="status">
          {mensaje}
        </p>
      )}
      <p className="text-xs text-stone-400">
        La planilla sirve para ver tus datos en Excel. El respaldo completo (incluye metas y altura) es el que sirve para
        restaurar en Ánfora. Las fotos no se incluyen.
      </p>
    </div>
  );
}
