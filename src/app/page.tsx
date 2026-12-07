"use client";

import { useRef } from "react";
import Formulario from "@/components/Formulario";
import Grafico from "@/components/Grafico";
import Historial from "@/components/Historial";
import Indicadores from "@/components/Indicadores";
import { guardarDatos, useDatos, type Datos, type Registro } from "@/lib/medidas";

function Tarjeta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-arcilla-100 bg-white/70 p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 font-serif text-xl text-arcilla-900">{titulo}</h2>
      {children}
    </section>
  );
}

export default function Home() {
  const datos = useDatos();
  const archivo = useRef<HTMLInputElement>(null);

  if (!datos) return null; // aún leyendo el navegador

  const ultimo = datos.registros.at(-1);

  function guardar(r: Registro, altura?: number) {
    guardarDatos({ altura: altura ?? datos!.altura, registros: [...datos!.registros, r] });
  }

  function borrar(id: string) {
    guardarDatos({ ...datos!, registros: datos!.registros.filter((r) => r.id !== id) });
  }

  function exportar() {
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `anfora-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const d = JSON.parse(await f.text()) as Datos;
      if (!Array.isArray(d.registros)) throw new Error();
      if (confirm(`¿Reemplazar tus datos actuales con ${d.registros.length} mediciones del respaldo?`)) {
        guardarDatos(d);
      }
    } catch {
      alert("El archivo no es un respaldo válido de Ánfora.");
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:py-12">
      <header className="grid gap-1">
        <h1 className="font-serif text-4xl text-arcilla-900 sm:text-5xl">Ánfora</h1>
        <p className="text-stone-600">Registra tus medidas y mira cómo cambia tu cuerpo, centímetro a centímetro.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Tarjeta titulo="Nueva medición">
          <Formulario alturaInicial={datos.altura} onGuardar={guardar} />
        </Tarjeta>

        <div className="grid content-start gap-6">
          <Tarjeta titulo="Tus indicadores">
            {ultimo ? (
              <Indicadores registro={ultimo} altura={datos.altura} />
            ) : (
              <p className="text-sm text-stone-500">Guarda tu primera medición para ver tus indicadores.</p>
            )}
          </Tarjeta>
          <Tarjeta titulo="Evolución">
            <Grafico registros={datos.registros} />
          </Tarjeta>
        </div>
      </div>

      <Tarjeta titulo="Historial">
        <Historial registros={datos.registros} onBorrar={borrar} />
      </Tarjeta>

      <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
        <p>Tus datos se guardan solo en este navegador. Nada se envía a internet.</p>
        <div className="flex gap-3">
          <button onClick={exportar} className="underline hover:text-arcilla-700">
            Descargar respaldo
          </button>
          <button onClick={() => archivo.current?.click()} className="underline hover:text-arcilla-700">
            Restaurar respaldo
          </button>
          <input ref={archivo} type="file" accept="application/json" hidden onChange={importar} />
        </div>
      </footer>
    </main>
  );
}
