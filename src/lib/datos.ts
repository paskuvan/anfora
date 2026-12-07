"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CAMPOS, type Campo, type Foto, type Metas, type Registro } from "./medidas";

const COLUMNAS = "id, fecha, notas, " + CAMPOS.map((c) => c.key).join(", ");

export type Estado = {
  cargando: boolean;
  error?: string;
  altura?: number;
  frecuenciaDias: number;
  registros: Registro[];
  metas: Metas;
  fotos: Foto[];
};

const INICIAL: Estado = { cargando: true, frecuenciaDias: 28, registros: [], metas: {}, fotos: [] };

function limpiar(fila: Record<string, unknown>): Registro {
  const r: Record<string, unknown> = { id: fila.id, fecha: fila.fecha };
  if (fila.notas) r.notas = fila.notas;
  for (const c of CAMPOS) if (fila[c.key] != null) r[c.key] = Number(fila[c.key]);
  return r as Registro;
}

function aFila(r: Omit<Registro, "id">) {
  const fila: Record<string, unknown> = { fecha: r.fecha, notas: r.notas ?? null };
  for (const c of CAMPOS) fila[c.key] = r[c.key] ?? null;
  return fila;
}

/** Comprime una imagen a JPEG de máx. 1600 px por lado. */
async function comprimir(archivo: File): Promise<Blob> {
  const img = await createImageBitmap(archivo);
  const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, mal) =>
    canvas.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo procesar la imagen"))), "image/jpeg", 0.85),
  );
}

export function useAnfora(sb: SupabaseClient, userId: string) {
  const [estado, setEstado] = useState<Estado>(INICIAL);

  const cargar = useCallback(async () => {
    const [perfil, mediciones, metas, fotos] = await Promise.all([
      sb.from("perfiles").select("altura, frecuencia_dias").maybeSingle(),
      sb.from("mediciones").select(COLUMNAS).order("fecha"),
      sb.from("metas").select("zona, valor"),
      sb.from("fotos").select("id, medicion_id, ruta, vista").order("creado"),
    ]);
    const error = perfil.error ?? mediciones.error ?? metas.error ?? fotos.error;
    if (error) {
      setEstado((e) => ({ ...e, cargando: false, error: error.message }));
      return;
    }
    let listaFotos = (fotos.data ?? []) as Foto[];
    if (listaFotos.length) {
      const { data: firmadas } = await sb.storage
        .from("fotos")
        .createSignedUrls(listaFotos.map((f) => f.ruta), 60 * 60);
      const porRuta = new Map(firmadas?.map((f) => [f.path, f.signedUrl]));
      listaFotos = listaFotos.map((f) => ({ ...f, url: porRuta.get(f.ruta) ?? undefined }));
    }
    setEstado({
      cargando: false,
      altura: perfil.data?.altura != null ? Number(perfil.data.altura) : undefined,
      frecuenciaDias: perfil.data?.frecuencia_dias ?? 28,
      registros: (mediciones.data ?? []).map((f) => limpiar(f as unknown as Record<string, unknown>)),
      metas: Object.fromEntries((metas.data ?? []).map((m) => [m.zona, Number(m.valor)])),
      fotos: listaFotos,
    });
  }, [sb]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde Supabase
    void cargar();
  }, [cargar]);

  async function ejecutar(p: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await p;
    if (error) throw new Error(error.message);
  }

  async function guardarPerfil(cambios: { altura?: number; frecuenciaDias?: number }) {
    await ejecutar(
      sb.from("perfiles").upsert({
        id: userId,
        altura: cambios.altura ?? estado.altura ?? null,
        frecuencia_dias: cambios.frecuenciaDias ?? estado.frecuenciaDias,
        actualizado: new Date().toISOString(),
      }),
    );
  }

  async function subirFoto(medicionId: string, archivo: File, vista: Foto["vista"]) {
    const ruta = `${userId}/${medicionId}-${vista}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    const blob = await comprimir(archivo);
    await ejecutar(sb.storage.from("fotos").upload(ruta, blob, { contentType: "image/jpeg" }));
    await ejecutar(sb.from("fotos").insert({ medicion_id: medicionId, ruta, vista }));
  }

  return {
    ...estado,
    recargar: cargar,

    async agregarMedicion(r: Omit<Registro, "id">, altura?: number, foto?: { archivo: File; vista: Foto["vista"] }) {
      const { data, error } = await sb.from("mediciones").insert(aFila(r)).select("id").single();
      if (error) throw new Error(error.message);
      if (altura && altura !== estado.altura) await guardarPerfil({ altura });
      if (foto) await subirFoto(data.id, foto.archivo, foto.vista);
      await cargar();
    },

    async importar(registros: Registro[], altura?: number, metas?: Metas) {
      if (registros.length) {
        await ejecutar(sb.from("mediciones").insert(registros.map((r) => aFila(r))));
      }
      if (altura && !estado.altura) await guardarPerfil({ altura });
      const filasMetas = Object.entries(metas ?? {})
        .filter(([zona, valor]) => CAMPOS.some((c) => c.key === zona) && Number(valor) > 0)
        .map(([zona, valor]) => ({ user_id: userId, zona, valor: Number(valor) }));
      if (filasMetas.length) await ejecutar(sb.from("metas").upsert(filasMetas));
      await cargar();
    },

    async borrarMedicion(id: string) {
      const rutas = estado.fotos.filter((f) => f.medicion_id === id).map((f) => f.ruta);
      if (rutas.length) await ejecutar(sb.storage.from("fotos").remove(rutas));
      await ejecutar(sb.from("mediciones").delete().eq("id", id));
      await cargar();
    },

    async guardarMeta(campo: Campo, valor?: number) {
      if (valor) await ejecutar(sb.from("metas").upsert({ user_id: userId, zona: campo, valor }));
      else await ejecutar(sb.from("metas").delete().eq("zona", campo));
      await cargar();
    },

    async guardarFrecuencia(dias: number) {
      await guardarPerfil({ frecuenciaDias: dias });
      await cargar();
    },

    async agregarFoto(medicionId: string, archivo: File, vista: Foto["vista"]) {
      await subirFoto(medicionId, archivo, vista);
      await cargar();
    },

    async borrarFoto(foto: Foto) {
      await ejecutar(sb.storage.from("fotos").remove([foto.ruta]));
      await ejecutar(sb.from("fotos").delete().eq("id", foto.id));
      await cargar();
    },
  };
}

export type Anfora = ReturnType<typeof useAnfora>;
