"use client";

import { formatearFecha, hoyISO, sumarDias } from "@/lib/medidas";

const FRECUENCIAS = [14, 21, 28];

function diasEntre(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

/** Descarga un evento .ics que se repite cada N días, para agregarlo al calendario del celular. */
function descargarCalendario(desde: string, dias: number) {
  const f = desde.replaceAll("-", "");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Anfora//ES",
    "BEGIN:VEVENT",
    `UID:anfora-${f}-${dias}@anfora`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${f}`,
    `RRULE:FREQ=DAILY;INTERVAL=${dias}`,
    "SUMMARY:Ánfora: toca medir 📏",
    "DESCRIPTION:En la mañana, en ayunas, con la cinta firme pero sin apretar.",
    "BEGIN:VALARM",
    "TRIGGER:PT9H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Ánfora: toca medir",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "anfora-recordatorio.ics";
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Recordatorio({
  ultimaFecha,
  frecuenciaDias,
  onCambiarFrecuencia,
}: {
  ultimaFecha?: string;
  frecuenciaDias: number;
  onCambiarFrecuencia: (dias: number) => Promise<void>;
}) {
  const hoy = hoyISO();
  const proxima = ultimaFecha ? sumarDias(ultimaFecha, frecuenciaDias) : hoy;
  const faltan = diasEntre(hoy, proxima);
  const toca = faltan <= 0;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${
        toca ? "border-arcilla-300 bg-arcilla-100" : "border-arcilla-100 bg-white/70"
      }`}
      role="status"
    >
      <div>
        <p className="font-medium text-arcilla-900">
          {!ultimaFecha
            ? "Haz tu primera medición hoy 📏"
            : toca
              ? "¡Hoy toca medir! 📏"
              : `Próxima medición: ${formatearFecha(proxima)}`}
        </p>
        <p className="text-sm text-stone-600">
          {ultimaFecha && toca && faltan < 0
            ? `Han pasado ${diasEntre(ultimaFecha, hoy)} días desde tu última medición.`
            : ultimaFecha && !toca
              ? `En ${faltan} ${faltan === 1 ? "día" : "días"}.`
              : "Medir con regularidad es lo que muestra tu evolución."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2 text-stone-600">
          Medir cada
          <select
            value={frecuenciaDias}
            onChange={(e) => onCambiarFrecuencia(Number(e.target.value)).catch((err) => alert(err.message))}
            className="rounded-md border border-arcilla-200 bg-white px-2 py-1"
          >
            {[...new Set([...FRECUENCIAS, frecuenciaDias])].map((d) => (
              <option key={d} value={d}>
                {d / 7} semanas
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => descargarCalendario(toca ? hoy : proxima, frecuenciaDias)}
          className="rounded-md border border-arcilla-200 bg-white px-3 py-1 text-arcilla-800 hover:bg-arcilla-50"
        >
          Agregar a mi calendario
        </button>
      </div>
    </div>
  );
}
