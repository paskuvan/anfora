"use client";

import { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import Formulario from "@/components/Formulario";
import Fotos from "@/components/Fotos";
import Grafico from "@/components/Grafico";
import Historial from "@/components/Historial";
import Indicadores from "@/components/Indicadores";
import Login from "@/components/Login";
import Metas from "@/components/Metas";
import Recordatorio from "@/components/Recordatorio";
import Respaldo from "@/components/Respaldo";
import { useAnfora } from "@/lib/datos";
import { borrarLocal, leerLocal, type Datos } from "@/lib/medidas";
import { supabase } from "@/lib/supabase";

function Tarjeta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-arcilla-100 bg-white/70 p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 font-serif text-xl text-arcilla-900">{titulo}</h2>
      {children}
    </section>
  );
}

export default function Home() {
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) {
    return (
      <main className="mx-auto grid max-w-lg gap-3 px-4 py-16">
        <h1 className="font-serif text-4xl text-arcilla-900">Ánfora</h1>
        <p className="text-stone-600">
          Falta configurar Supabase. Crea el archivo <code>.env.local</code> con{" "}
          <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (ver README) y
          reinicia el servidor.
        </p>
      </main>
    );
  }
  if (sesion === undefined) return null; // verificando sesión
  if (!sesion) return <Login sb={supabase} />;
  return <App sb={supabase} sesion={sesion} />;
}

function App({ sb, sesion }: { sb: SupabaseClient; sesion: Session }) {
  const a = useAnfora(sb, sesion.user.id);
  const [local, setLocal] = useState<Datos | null>(null);
  const [importando, setImportando] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leer localStorage solo en el navegador
    setLocal(leerLocal());
  }, []);

  if (a.cargando) {
    return <p className="p-8 text-center text-stone-500">Cargando tus medidas…</p>;
  }

  const ultimo = a.registros.at(-1);

  async function importarLocal() {
    if (!local) return;
    setImportando(true);
    try {
      const existentes = new Set(a.registros.map((r) => r.fecha));
      await a.importar(local.registros.filter((r) => !existentes.has(r.fecha)), local.altura);
      borrarLocal();
      setLocal(null);
    } catch (err) {
      alert(`No se pudo importar: ${(err as Error).message}`);
    } finally {
      setImportando(false);
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:py-12">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="font-serif text-4xl text-arcilla-900 sm:text-5xl">Ánfora</h1>
          <p className="text-stone-600">Registra tus medidas y mira cómo cambia tu cuerpo, centímetro a centímetro.</p>
        </div>
        <div className="text-right text-xs text-stone-500">
          <p>{sesion.user.email}</p>
          <button onClick={() => sb.auth.signOut()} className="underline hover:text-arcilla-700">
            Cerrar sesión
          </button>
        </div>
      </header>

      {a.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          No se pudieron cargar tus datos: {a.error}
        </p>
      )}

      {local && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm">
          <p className="text-emerald-900">
            Encontramos {local.registros.length} {local.registros.length === 1 ? "medición" : "mediciones"} de la
            versión anterior en este navegador. ¿Las pasamos a tu cuenta?
          </p>
          <div className="flex gap-3">
            <button
              onClick={importarLocal}
              disabled={importando}
              className="rounded-md bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {importando ? "Importando…" : "Importar"}
            </button>
            <button onClick={() => setLocal(null)} className="text-emerald-900 underline">
              Ahora no
            </button>
          </div>
        </div>
      )}

      <Recordatorio
        ultimaFecha={ultimo?.fecha}
        frecuenciaDias={a.frecuenciaDias}
        onCambiarFrecuencia={a.guardarFrecuencia}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Tarjeta titulo="Nueva medición">
          <Formulario alturaInicial={a.altura} ultimo={ultimo} onGuardar={a.agregarMedicion} />
        </Tarjeta>

        <div className="grid content-start gap-6">
          <Tarjeta titulo="Tus indicadores">
            {ultimo ? (
              <Indicadores registro={ultimo} altura={a.altura} />
            ) : (
              <p className="text-sm text-stone-500">Guarda tu primera medición para ver tus indicadores.</p>
            )}
          </Tarjeta>
          <Tarjeta titulo="Evolución">
            <Grafico registros={a.registros} metas={a.metas} />
          </Tarjeta>
        </div>
      </div>

      <Tarjeta titulo="Metas">
        <Metas registros={a.registros} metas={a.metas} onGuardar={a.guardarMeta} />
      </Tarjeta>

      <Tarjeta titulo="Fotos de progreso">
        <Fotos registros={a.registros} fotos={a.fotos} onSubir={a.agregarFoto} onBorrar={a.borrarFoto} />
      </Tarjeta>

      <Tarjeta titulo="Historial">
        <Historial
          registros={a.registros}
          onBorrar={(id) => a.borrarMedicion(id).catch((err) => alert(err.message))}
        />
      </Tarjeta>

      <Tarjeta titulo="Respaldo de tus datos">
        <Respaldo
          registros={a.registros}
          altura={a.altura}
          frecuenciaDias={a.frecuenciaDias}
          metas={a.metas}
          onRestaurar={a.importar}
        />
      </Tarjeta>

      <footer className="text-xs text-stone-500">
        Tus datos están protegidos en tu cuenta: solo tú puedes verlos.
      </footer>
    </main>
  );
}
