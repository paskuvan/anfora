"use client";

import { useState } from "react";
import { VISTAS, formatearFecha, type Foto, type Registro } from "@/lib/medidas";

type Vista = Foto["vista"];

function Panel({
  titulo,
  registros,
  medicionId,
  onElegir,
  foto,
  onBorrar,
}: {
  titulo: string;
  registros: Registro[];
  medicionId?: string;
  onElegir: (id: string) => void;
  foto?: Foto;
  onBorrar: (f: Foto) => void;
}) {
  return (
    <div className="grid content-start gap-2">
      <label className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-stone-600">{titulo}</span>
        <select
          value={medicionId ?? ""}
          onChange={(e) => onElegir(e.target.value)}
          className="rounded-md border border-arcilla-200 bg-white px-2 py-1"
        >
          {registros.map((r) => (
            <option key={r.id} value={r.id}>
              {formatearFecha(r.fecha)}
            </option>
          ))}
        </select>
      </label>
      <div className="relative grid aspect-[3/4] place-items-center overflow-hidden rounded-xl bg-arcilla-50">
        {foto?.url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal de Supabase */}
            <img src={foto.url} alt={`Foto de ${titulo.toLowerCase()}`} className="h-full w-full object-cover" />
            <button
              onClick={() => confirm("¿Borrar esta foto?") && onBorrar(foto)}
              className="absolute right-2 top-2 rounded-md bg-white/85 px-2 py-1 text-xs text-stone-600 hover:text-red-600"
            >
              Borrar
            </button>
          </>
        ) : (
          <p className="px-4 text-center text-sm text-stone-400">Sin foto en esta vista</p>
        )}
      </div>
    </div>
  );
}

export default function Fotos({
  registros,
  fotos,
  onSubir,
  onBorrar,
}: {
  registros: Registro[];
  fotos: Foto[];
  onSubir: (medicionId: string, archivo: File, vista: Vista) => Promise<void>;
  onBorrar: (f: Foto) => Promise<void>;
}) {
  const conFoto = registros.filter((r) => fotos.some((f) => f.medicion_id === r.id));
  const [vista, setVista] = useState<Vista>("frente");
  const [antesId, setAntesId] = useState<string>();
  const [despuesId, setDespuesId] = useState<string>();
  const [subiendo, setSubiendo] = useState(false);

  const antes = antesId ?? conFoto[0]?.id ?? registros[0]?.id;
  const despues = despuesId ?? conFoto.at(-1)?.id ?? registros.at(-1)?.id;
  const fotoDe = (id?: string) => fotos.filter((f) => f.medicion_id === id && f.vista === vista).at(-1);

  async function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const archivo = fd.get("archivo");
    if (!(archivo instanceof File) || !archivo.size) return;
    setSubiendo(true);
    try {
      await onSubir(String(fd.get("medicion")), archivo, String(fd.get("vista")) as Vista);
      form.reset();
    } catch (err) {
      alert(`No se pudo subir la foto: ${(err as Error).message}`);
    } finally {
      setSubiendo(false);
    }
  }

  if (!registros.length) {
    return <p className="text-sm text-stone-500">Guarda una medición para poder agregarle fotos.</p>;
  }

  const borrar = (f: Foto) => onBorrar(f).catch((err) => alert(err.message));

  return (
    <div className="grid gap-5">
      <div className="flex gap-2" role="tablist">
        {VISTAS.map((v) => (
          <button
            key={v.key}
            role="tab"
            aria-selected={v.key === vista}
            onClick={() => setVista(v.key)}
            className={`rounded-full px-3 py-1 text-sm transition ${
              v.key === vista ? "bg-arcilla-600 text-white" : "bg-arcilla-50 text-arcilla-800 hover:bg-arcilla-100"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Panel titulo="Antes" registros={registros} medicionId={antes} onElegir={setAntesId} foto={fotoDe(antes)} onBorrar={borrar} />
        <Panel titulo="Después" registros={registros} medicionId={despues} onElegir={setDespuesId} foto={fotoDe(despues)} onBorrar={borrar} />
      </div>

      <form onSubmit={subir} className="flex flex-wrap items-center gap-3 border-t border-arcilla-100 pt-4 text-sm">
        <span className="font-medium text-stone-600">Agregar foto a</span>
        <select name="medicion" defaultValue={registros.at(-1)?.id} className="rounded-md border border-arcilla-200 bg-white px-2 py-1">
          {registros.map((r) => (
            <option key={r.id} value={r.id}>
              {formatearFecha(r.fecha)}
            </option>
          ))}
        </select>
        <select name="vista" value={vista} onChange={(e) => setVista(e.target.value as Vista)} className="rounded-md border border-arcilla-200 bg-white px-2 py-1">
          {VISTAS.map((v) => (
            <option key={v.key} value={v.key}>
              {v.label}
            </option>
          ))}
        </select>
        <input
          type="file"
          name="archivo"
          accept="image/*"
          required
          className="text-xs file:mr-2 file:rounded-md file:border-0 file:bg-arcilla-50 file:px-3 file:py-1.5 file:text-arcilla-800"
        />
        <button
          disabled={subiendo}
          className="rounded-md bg-arcilla-600 px-3 py-1.5 font-medium text-white hover:bg-arcilla-700 disabled:opacity-60"
        >
          {subiendo ? "Subiendo…" : "Subir"}
        </button>
      </form>
      <p className="text-xs text-stone-400">
        Tus fotos se guardan en un espacio privado: solo tú puedes verlas. Para comparar mejor, usa la misma luz, ropa y
        distancia.
      </p>
    </div>
  );
}
