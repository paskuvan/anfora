import { ZONAS, formatearFecha, type Registro } from "@/lib/medidas";

const COLUMNAS = [{ key: "peso", label: "Peso" }, ...ZONAS.map((z) => ({ key: z.key, label: z.label }))] as const;

function Diferencia({ actual, anterior }: { actual?: number; anterior?: number }) {
  if (actual === undefined || anterior === undefined) return null;
  const d = Math.round((actual - anterior) * 10) / 10;
  if (d === 0) return <span className="ml-1 text-xs text-stone-400">=</span>;
  return (
    <span className={`ml-1 text-xs ${d < 0 ? "text-emerald-700" : "text-arcilla-600"}`}>
      {d > 0 ? "+" : "−"}
      {Math.abs(d).toLocaleString("es-CL")}
    </span>
  );
}

export default function Historial({
  registros,
  onBorrar,
}: {
  registros: Registro[];
  onBorrar: (id: string) => void;
}) {
  if (registros.length === 0) {
    return <p className="text-sm text-stone-500">Aún no hay mediciones guardadas.</p>;
  }
  // Solo mostramos columnas que tengan algún dato
  const columnas = COLUMNAS.filter((c) => registros.some((r) => r[c.key] !== undefined));
  const filas = [...registros].reverse(); // más reciente primero

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-arcilla-100 text-left text-xs uppercase tracking-wide text-stone-500">
            <th className="py-2 pr-4 font-medium">Fecha</th>
            {columnas.map((c) => (
              <th key={c.key} className="py-2 pr-4 text-right font-medium">
                {c.label}
              </th>
            ))}
            <th className="py-2 pr-4 font-medium">Notas</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {filas.map((r, i) => {
            const anterior = filas[i + 1];
            return (
              <tr key={r.id} className="border-b border-arcilla-50 last:border-0">
                <td className="whitespace-nowrap py-2 pr-4 text-stone-700">{formatearFecha(r.fecha)}</td>
                {columnas.map((c) => (
                  <td key={c.key} className="whitespace-nowrap py-2 pr-4 text-right tabular-nums text-stone-800">
                    {r[c.key] !== undefined ? r[c.key]!.toLocaleString("es-CL") : "—"}
                    <Diferencia actual={r[c.key]} anterior={anterior?.[c.key]} />
                  </td>
                ))}
                <td className="max-w-48 truncate py-2 pr-4 text-stone-500" title={r.notas}>
                  {r.notas}
                </td>
                <td className="py-2 text-right">
                  <button
                    onClick={() => confirm("¿Borrar esta medición?") && onBorrar(r.id)}
                    className="text-xs text-stone-400 hover:text-red-600"
                    aria-label={`Borrar medición del ${formatearFecha(r.fecha)}`}
                  >
                    Borrar
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-stone-400">Peso en kg, medidas en cm. La diferencia es respecto a la medición anterior.</p>
    </div>
  );
}
