"use client";

import { useState } from "react";
import { VISTAS, ZONAS, hoyISO, type Foto, type Registro, type Zona } from "@/lib/medidas";

function num(v: FormDataEntryValue | null) {
  if (v === null || String(v).trim() === "") return undefined;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export const claseInput =
  "w-full rounded-lg border border-arcilla-200 bg-white px-3 py-2 text-stone-800 outline-none focus:border-arcilla-500 focus:ring-2 focus:ring-arcilla-200";

export default function Formulario({
  alturaInicial,
  onGuardar,
}: {
  alturaInicial?: number;
  onGuardar: (
    r: Omit<Registro, "id">,
    altura?: number,
    foto?: { archivo: File; vista: Foto["vista"] },
  ) => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const registro: Omit<Registro, "id"> = {
      fecha: String(fd.get("fecha") || hoyISO()),
      peso: num(fd.get("peso")),
      notas: String(fd.get("notas") ?? "").trim() || undefined,
    };
    for (const z of ZONAS) registro[z.key as Zona] = num(fd.get(z.key));
    if (!registro.peso && !ZONAS.some((z) => registro[z.key])) {
      setError("Ingresa al menos el peso o una medida.");
      return;
    }
    const archivo = fd.get("foto");
    const foto =
      archivo instanceof File && archivo.size > 0
        ? { archivo, vista: String(fd.get("vista")) as Foto["vista"] }
        : undefined;

    setError("");
    setGuardando(true);
    try {
      await onGuardar(registro, num(fd.get("altura")), foto);
      form.reset();
    } catch (err) {
      setError(`No se pudo guardar: ${(err as Error).message}`);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-4">
      <div className="grid grid-cols-3 gap-3">
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-stone-600">Fecha</span>
          <input type="date" name="fecha" defaultValue={hoyISO()} required className={claseInput} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-stone-600">Peso (kg)</span>
          <input name="peso" inputMode="decimal" className={claseInput} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-stone-600">Altura (cm)</span>
          <input
            name="altura"
            inputMode="decimal"
            defaultValue={alturaInicial}
            key={alturaInicial}
            className={claseInput}
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ZONAS.map((z) => (
          <label key={z.key} className="grid gap-1 text-sm" title={z.ayuda}>
            <span className="font-medium text-stone-600">{z.label} (cm)</span>
            <input name={z.key} inputMode="decimal" className={claseInput} />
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
        <input name="notas" maxLength={500} placeholder="Ej: día 3 del ciclo, retención de líquido…" className={claseInput} />
      </label>

      <fieldset className="grid gap-2 rounded-lg border border-dashed border-arcilla-200 p-3 text-sm">
        <legend className="px-1 font-medium text-stone-600">Foto de progreso (opcional)</legend>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            name="foto"
            accept="image/*"
            className="text-xs file:mr-2 file:rounded-md file:border-0 file:bg-arcilla-50 file:px-3 file:py-1.5 file:text-arcilla-800"
          />
          <select name="vista" className="rounded-md border border-arcilla-200 bg-white px-2 py-1 text-sm">
            {VISTAS.map((v) => (
              <option key={v.key} value={v.key}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-stone-400">Privada: solo tú puedes verla.</p>
      </fieldset>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={guardando}
        className="rounded-lg bg-arcilla-600 px-4 py-2.5 font-medium text-white transition hover:bg-arcilla-700 disabled:opacity-60"
      >
        {guardando ? "Guardando…" : "Guardar medición"}
      </button>
    </form>
  );
}
