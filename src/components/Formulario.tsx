"use client";

import { useEffect, useRef, useState } from "react";
import { VISTAS, ZONAS, formatearFecha, hoyISO, type Foto, type Registro, type Zona } from "@/lib/medidas";

function num(v: FormDataEntryValue | null) {
  if (v === null || String(v).trim() === "") return undefined;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export const claseInput =
  "w-full min-w-0 rounded-lg border border-arcilla-200 bg-white px-3 py-2 text-stone-800 outline-none focus:border-arcilla-500 focus:ring-2 focus:ring-arcilla-200";

/** Campo numérico con la unidad dentro del input y el valor anterior como referencia. */
function CampoNumero({
  nombre,
  etiqueta,
  unidad,
  anterior,
  ayuda,
  opcional,
  defaultValue,
}: {
  nombre: string;
  etiqueta: string;
  unidad: string;
  anterior?: number;
  ayuda?: string;
  opcional?: boolean;
  defaultValue?: number;
}) {
  return (
    <label className="group grid min-w-0 gap-1 text-sm">
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-medium text-stone-700">
          {etiqueta}
          {opcional && <span className="ml-1 text-xs font-normal text-stone-400">opcional</span>}
        </span>
        {ayuda && (
          <span
            className="cursor-help text-xs text-arcilla-600"
            title={ayuda}
            aria-label={`Cómo medir ${etiqueta.toLowerCase()}: ${ayuda}`}
          >
            ⓘ
          </span>
        )}
      </span>
      <span className="relative block">
        <input
          name={nombre}
          inputMode="decimal"
          defaultValue={defaultValue}
          placeholder={anterior !== undefined ? anterior.toLocaleString("es-CL") : ""}
          className={`${claseInput} pr-10 tabular-nums placeholder:text-stone-300`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-xs text-stone-400">
          {unidad}
        </span>
      </span>
    </label>
  );
}

export default function Formulario({
  alturaInicial,
  ultimo,
  onGuardar,
}: {
  alturaInicial?: number;
  ultimo?: Registro;
  onGuardar: (
    r: Omit<Registro, "id">,
    altura?: number,
    foto?: { archivo: File; vista: Foto["vista"] },
  ) => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [listo, setListo] = useState(false);
  const [editarAltura, setEditarAltura] = useState(false);
  const [foto, setFoto] = useState<File | null>(null);
  const [vista, setVista] = useState<Foto["vista"]>("frente");
  const inputFoto = useRef<HTMLInputElement>(null);

  // Miniatura de la foto elegida
  const [miniatura, setMiniatura] = useState<string>();
  useEffect(() => {
    if (!foto) return;
    const url = URL.createObjectURL(foto);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL temporal ligada al archivo elegido
    setMiniatura(url);
    return () => {
      URL.revokeObjectURL(url);
      setMiniatura(undefined);
    };
  }, [foto]);

  const pedirAltura = !alturaInicial || editarAltura;
  const principales = ZONAS.filter((z) => z.key !== "brazo" && z.key !== "cuello");
  const opcionales = ZONAS.filter((z) => z.key === "brazo" || z.key === "cuello");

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
    setError("");
    setGuardando(true);
    try {
      await onGuardar(registro, num(fd.get("altura")), foto ? { archivo: foto, vista } : undefined);
      form.reset();
      setFoto(null);
      setEditarAltura(false);
      setListo(true);
      setTimeout(() => setListo(false), 3000);
    } catch (err) {
      setError(`No se pudo guardar: ${(err as Error).message}`);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-6">
      {/* ---------- Fecha, peso y altura ---------- */}
      <div className="grid gap-4">
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-stone-700">Fecha</span>
          <input type="date" name="fecha" defaultValue={hoyISO()} max={hoyISO()} required className={claseInput} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <CampoNumero nombre="peso" etiqueta="Peso" unidad="kg" anterior={ultimo?.peso} />
          {pedirAltura ? (
            <CampoNumero nombre="altura" etiqueta="Altura" unidad="cm" defaultValue={alturaInicial} />
          ) : (
            <div className="grid gap-1 text-sm">
              <span className="font-medium text-stone-700">Altura</span>
              <p className="flex items-center justify-between rounded-lg bg-arcilla-50 px-3 py-2 text-stone-700">
                <span className="tabular-nums">{alturaInicial?.toLocaleString("es-CL")} cm</span>
                <button
                  type="button"
                  onClick={() => setEditarAltura(true)}
                  className="text-xs text-arcilla-700 underline"
                >
                  Cambiar
                </button>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ---------- Medidas ---------- */}
      <fieldset className="grid gap-3">
        <legend className="mb-3 flex w-full items-baseline justify-between">
          <span className="font-serif text-lg text-arcilla-900">Medidas</span>
          {ultimo && (
            <span className="text-xs text-stone-400">En gris: tu medición del {formatearFecha(ultimo.fecha)}</span>
          )}
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {principales.map((z) => (
            <CampoNumero key={z.key} nombre={z.key} etiqueta={z.label} unidad="cm" anterior={ultimo?.[z.key]} ayuda={z.ayuda} />
          ))}
          {opcionales.map((z) => (
            <CampoNumero
              key={z.key}
              nombre={z.key}
              etiqueta={z.label}
              unidad="cm"
              anterior={ultimo?.[z.key]}
              ayuda={z.ayuda.replace("Opcional. ", "")}
              opcional
            />
          ))}
        </div>
        <details className="rounded-lg bg-arcilla-50/60 px-3 py-2 text-sm text-stone-600">
          <summary className="cursor-pointer select-none text-arcilla-700">📏 Consejos para medir</summary>
          <ul className="mt-2 grid list-disc gap-1 pl-5">
            <li>Mide a la misma hora, idealmente en la mañana y en ayunas.</li>
            <li>Cinta firme pero sin apretar, paralela al suelo.</li>
            <li>Toca el ⓘ de cada medida para ver dónde poner la cinta.</li>
          </ul>
        </details>
      </fieldset>

      {/* ---------- Foto ---------- */}
      <fieldset className="grid gap-3">
        <legend className="mb-3 font-serif text-lg text-arcilla-900">
          Foto de progreso <span className="font-sans text-xs text-stone-400">opcional</span>
        </legend>
        <input
          ref={inputFoto}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
        />
        {foto && miniatura ? (
          <div className="flex items-center gap-3 rounded-xl border border-arcilla-100 bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local */}
            <img src={miniatura} alt="Vista previa de la foto elegida" className="h-16 w-12 rounded-md object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-stone-700">{foto.name}</p>
              <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Vista de la foto">
                {VISTAS.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    role="radio"
                    aria-checked={vista === v.key}
                    onClick={() => setVista(v.key)}
                    className={`rounded-full px-2.5 py-0.5 text-xs transition ${
                      vista === v.key ? "bg-arcilla-600 text-white" : "bg-arcilla-50 text-arcilla-800 hover:bg-arcilla-100"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFoto(null);
                if (inputFoto.current) inputFoto.current.value = "";
              }}
              className="px-2 text-sm text-stone-400 hover:text-red-600"
              aria-label="Quitar foto"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputFoto.current?.click()}
            className="grid place-items-center gap-1 rounded-xl border-2 border-dashed border-arcilla-200 px-4 py-5 text-sm text-stone-500 transition hover:border-arcilla-400 hover:bg-arcilla-50/50"
          >
            <span className="text-2xl" aria-hidden>
              📷
            </span>
            <span className="font-medium text-arcilla-700">Agregar foto</span>
            <span className="text-xs text-stone-400">Privada: solo tú puedes verla</span>
          </button>
        )}
      </fieldset>

      {/* ---------- Notas ---------- */}
      <label className="grid gap-1 text-sm">
        <span className="font-medium text-stone-700">
          Notas <span className="text-xs font-normal text-stone-400">opcional</span>
        </span>
        <textarea
          name="notas"
          rows={2}
          maxLength={500}
          placeholder="Ej: día 3 del ciclo, retención de líquido…"
          className={`${claseInput} resize-none`}
        />
      </label>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={guardando}
        className="rounded-xl bg-arcilla-600 px-4 py-3 font-medium text-white shadow-sm transition hover:bg-arcilla-700 disabled:opacity-60"
      >
        {guardando ? "Guardando…" : listo ? "¡Guardada! ✓" : "Guardar medición"}
      </button>
    </form>
  );
}
