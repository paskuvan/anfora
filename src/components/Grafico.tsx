"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CAMPOS as OPCIONES, formatearFecha, type Metas, type Registro } from "@/lib/medidas";

export default function Grafico({ registros, metas = {} }: { registros: Registro[]; metas?: Metas }) {
  const disponibles = OPCIONES.filter((o) => registros.some((r) => r[o.key] !== undefined));
  const [elegida, setElegida] = useState<string>("cintura");
  const opcion = disponibles.find((o) => o.key === elegida) ?? disponibles[0];

  if (!opcion) return <p className="text-sm text-stone-500">Guarda una medición para ver tu evolución.</p>;

  const datos = registros
    .filter((r) => r[opcion.key] !== undefined)
    .map((r) => ({ fecha: r.fecha, valor: r[opcion.key] }));
  const meta = metas[opcion.key];
  const valores = datos.map((d) => d.valor!).concat(meta ?? []);
  const dominio = [Math.floor(Math.min(...valores) - 2), Math.ceil(Math.max(...valores) + 2)];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        {disponibles.map((o) => (
          <button
            key={o.key}
            role="tab"
            aria-selected={o.key === opcion.key}
            onClick={() => setElegida(o.key)}
            className={`rounded-full px-3 py-1 text-sm transition ${
              o.key === opcion.key
                ? "bg-arcilla-600 text-white"
                : "bg-arcilla-50 text-arcilla-800 hover:bg-arcilla-100"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {datos.length < 2 && (
        <p className="text-sm text-stone-500">
          Con tu próxima medición vas a ver la línea de evolución. Te sugerimos medir cada 2 a 4 semanas.
        </p>
      )}

      <div className="h-64 w-full">
        <ResponsiveContainer>
          <LineChart data={datos} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="#f1e4dc" vertical={false} />
            <XAxis
              dataKey="fecha"
              tickFormatter={(f: string) => formatearFecha(f).replace(/ de \d{4}|\s\d{4}$/, "")}
              tick={{ fontSize: 12, fill: "#78716c" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={dominio}
              tick={{ fontSize: 12, fill: "#78716c" }}
              axisLine={false}
              tickLine={false}
              unit={` ${opcion.unidad}`}
              width={64}
            />
            <Tooltip
              labelFormatter={(f) => formatearFecha(String(f))}
              formatter={(v) => [`${Number(v).toLocaleString("es-CL")} ${opcion.unidad}`, opcion.label]}
              contentStyle={{ borderRadius: 8, borderColor: "#ead5c9" }}
            />
            {meta !== undefined && (
              <ReferenceLine
                y={meta}
                stroke="#059669"
                strokeDasharray="6 4"
                label={{ value: `Meta ${meta.toLocaleString("es-CL")}`, position: "insideTopRight", fill: "#047857", fontSize: 12 }}
              />
            )}
            <Line
              type="monotone"
              dataKey="valor"
              stroke="#b5562f"
              strokeWidth={2.5}
              dot={{ r: 4, fill: "#b5562f" }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
