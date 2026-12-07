import { calcularIndicadores, formatearFecha, type Registro } from "@/lib/medidas";

export default function Indicadores({ registro, altura }: { registro: Registro; altura?: number }) {
  const indicadores = calcularIndicadores(registro, altura);
  if (indicadores.length === 0) {
    return (
      <p className="text-sm text-stone-500">
        Agrega tu altura, peso, cintura y cadera para ver tus indicadores.
      </p>
    );
  }
  return (
    <div className="grid gap-3">
      <p className="text-sm text-stone-500">Según tu medición del {formatearFecha(registro.fecha)}</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {indicadores.map((i) => (
          <div key={i.nombre} className="rounded-xl border border-arcilla-100 bg-white p-4" title={i.descripcion}>
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{i.nombre}</p>
            <p className="mt-1 text-3xl font-semibold text-arcilla-800 tabular-nums">{i.formato}</p>
            <p className="mt-1 text-xs text-stone-500">{i.referencia}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-stone-400">
        Indicadores orientativos, no reemplazan una evaluación profesional. Lo valioso es la tendencia en el tiempo.
      </p>
    </div>
  );
}
