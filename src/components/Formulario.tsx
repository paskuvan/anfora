"use client";

import { useState } from "react";
import { ZONAS, nuevoId, type Registro, type Zona } from "@/lib/medidas";

function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function num(v: FormDataEntryValue | null) {
  if (v === null || String(v).trim() === "") return undefined;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export default function Formulario({
  alturaInicial,
  onGuardar,
}: {
  alturaInicial?: number;
  onGuardar: (r: Registro, altura?: number) => void;
}) {
  const [error, setError] = useState("");

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const registro: Registro = {
      id: nuevoId(),
      fecha: String(fd.get("fecha") || hoy()),
      peso: num(fd.get("peso")),
      notas: String(fd.get("notas") ?? "").trim() || undefined,
    };
    for (const z of ZONAS) registro[z.key as Zona] = num(fd.get(z.key));
    const tieneAlgo = registro.peso || ZONAS.some((z) => registro[z.key]);
    if (!tieneAlgo) {
      setError("Ingresa al menos el peso o una medida.");
      return;
    }
    setError("");
    onGuardar(registro, num(fd.get("altura")));
    e.currentTarget.reset();
  }

  const input =
    "w-full rounded-lg border border-arcilla-200 bg-white px-3 py-2 text-stone-800 outline-none focus:border-arcilla-500 focus:ring-2 focus:ring-arcilla-200";

  return (
    <form onSubmit={enviar} className="grid gap-4">
      <div className="grid grid-cols-3 gap-3">
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-stone-600">Fecha</span>
          <input type="date" name="fecha" defaultValue={hoy()} required className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-stone-600">Peso (kg)</span>
          <input name="peso" inputMode="decimal" placeholder="83" className={input} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-stone-600">Altura (cm)</span>
          <input
            name="altura"
            inputMode="decimal"
            placeholder="159"
            defaultValue={alturaInicial}
            key={alturaInicial}
            className={input}
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ZONAS.map((z) => (
          <label key={z.key} className="grid gap-1 text-sm" title={z.ayuda}>
            <span className="font-medium text-stone-600">{z.label} (cm)</span>
            <input name={z.key} inputMode="decimal" className={input} />
          </label>
        ))}
      </div>

      <details className="text-sm text-stone-500">
        <summary className="cursor-pointer select-none text-arcilla-700">¿Cómo medir cada zona?</summary>
        <ul className="mt-2 grid gap-1 pl-4">
          {ZONAS.map((z) => (
            <li key={z.key}>
              <b className="text-stone-700">{z.label}:</b> {z.ayuda}
            </li>
          ))}
          <li className="mt-1">
            Mide siempre a la misma hora (idealmente en la mañana, en ayunas) y con la cinta firme pero sin
            apretar.
          </li>
        </ul>
      </details>

      <label className="grid gap-1 text-sm">
        <span className="font-medium text-stone-600">Notas</span>
        <input name="notas" placeholder="Ej: día 3 del ciclo, retención de líquido…" className={input} />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        className="rounded-lg bg-arcilla-600 px-4 py-2.5 font-medium text-white transition hover:bg-arcilla-700"
      >
        Guardar medición
      </button>
    </form>
  );
}
