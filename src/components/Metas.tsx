"use client";

import { useState } from "react";
import { CAMPOS, type Campo, type Metas as TMetas, type Registro } from "@/lib/medidas";

function progreso(registros: Registro[], campo: Campo, meta: number) {
  const valores = registros.map((r) => r[campo]).filter((v): v is number => v !== undefined);
  if (!valores.length) return null;
  const inicio = valores[0];
  const actual = valores.at(-1)!;
  const baja = meta < inicio; // la meta es bajar (o subir si es mayor)
  const lograda = baja ? actual <= meta : actual >= meta;
  const total = Math.abs(inicio - meta);
  const avance = total === 0 ? 1 : Math.max(0, Math.min(1, (baja ? inicio - actual : actual - inicio) / total));
  const falta = Math.round(Math.abs(actual - meta) * 10) / 10;
  return { actual, lograda, avance, falta };
}

export default function Metas({
  registros,
  metas,
  onGuardar,
}: {
  registros: Registro[];
  metas: TMetas;
  onGuardar: (campo: Campo, valor?: number) => Promise<void>;
}) {
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const definidas = CAMPOS.filter((c) => metas[c.key] !== undefined);

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setGuardando(true);
    try {
      for (const c of CAMPOS) {
        const crudo = String(fd.get(c.key) ?? "").replace(",", ".").trim();
        const valor = crudo ? Number(crudo) : undefined;
        if (valor !== metas[c.key] && (valor === undefined || valor > 0)) await onGuardar(c.key, valor);
      }
      setEditando(false);
    } catch (err) {
      alert(`No se pudieron guardar las metas: ${(err as Error).message}`);
    } finally {
      setGuardando(false);
    }
  }

  if (editando) {
    return (
      <form onSubmit={guardar} className="grid gap-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CAMPOS.map((c) => (
            <label key={c.key} className="grid gap-1 text-sm">
              <span className="font-medium text-stone-600">
                {c.label} ({c.unidad})
              </span>
              <input
                name={c.key}
                inputMode="decimal"
                defaultValue={metas[c.key]}
                className="w-full rounded-lg border border-arcilla-200 bg-white px-3 py-2 outline-none focus:border-arcilla-500"
              />
            </label>
          ))}
        </div>
        <p className="text-xs text-stone-400">Deja vacío lo que no quieras como meta.</p>
        <div className="flex gap-2">
          <button
            disabled={guardando}
            className="rounded-lg bg-arcilla-600 px-4 py-2 text-sm font-medium text-white hover:bg-arcilla-700 disabled:opacity-60"
          >
            {guardando ? "Guardando…" : "Guardar metas"}
          </button>
          <button type="button" onClick={() => setEditando(false)} className="px-3 text-sm text-stone-500">
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="grid gap-4">
      {definidas.length === 0 ? (
        <p className="text-sm text-stone-500">
          Define una meta, por ejemplo tu cintura, y verás cuánto te falta y una línea de meta en el gráfico.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {definidas.map((c) => {
            const meta = metas[c.key]!;
            const p = progreso(registros, c.key, meta);
            return (
              <li key={c.key} className="rounded-xl border border-arcilla-100 bg-white p-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-medium text-stone-700">{c.label}</span>
                  <span className="text-sm text-stone-500 tabular-nums">
                    meta {meta.toLocaleString("es-CL")} {c.unidad}
                  </span>
                </div>
                {p ? (
                  <>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-arcilla-50">
                      <div
                        className={`h-full rounded-full ${p.lograda ? "bg-emerald-600" : "bg-arcilla-500"}`}
                        style={{ width: `${Math.round(p.avance * 100)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-sm text-stone-600">
                      {p.lograda
                        ? "¡Meta lograda! 🎉"
                        : `Te faltan ${p.falta.toLocaleString("es-CL")} ${c.unidad} (hoy: ${p.actual.toLocaleString("es-CL")})`}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-stone-500">Aún no tienes mediciones de {c.label.toLowerCase()}.</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button onClick={() => setEditando(true)} className="justify-self-start text-sm text-arcilla-700 underline">
        {definidas.length ? "Editar metas" : "Definir metas"}
      </button>
    </div>
  );
}
