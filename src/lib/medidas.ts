// ---------- Tipos ----------

export const ZONAS = [
  { key: "pecho", label: "Pecho", ayuda: "Por la parte más prominente del busto, cinta horizontal." },
  { key: "cintura", label: "Cintura", ayuda: "En la parte más estrecha, sobre el ombligo, sin apretar el abdomen." },
  { key: "cadera", label: "Cadera", ayuda: "Por la parte más ancha de los glúteos, pies juntos." },
  { key: "muslo", label: "Muslo", ayuda: "Parte más ancha del muslo, justo bajo el glúteo." },
  { key: "brazo", label: "Brazo", ayuda: "Opcional. Punto medio entre hombro y codo, brazo relajado." },
  { key: "cuello", label: "Cuello", ayuda: "Opcional. Bajo la nuez, cinta horizontal." },
] as const;

export type Zona = (typeof ZONAS)[number]["key"];
export type Campo = "peso" | Zona;

export const CAMPOS: { key: Campo; label: string; unidad: string }[] = [
  { key: "peso", label: "Peso", unidad: "kg" },
  ...ZONAS.map((z) => ({ key: z.key, label: z.label, unidad: "cm" })),
];

export type Registro = {
  id: string;
  fecha: string; // YYYY-MM-DD
  peso?: number; // kg
  notas?: string;
} & Partial<Record<Zona, number>>;

export type Datos = {
  altura?: number; // cm
  registros: Registro[];
};

export type Metas = Partial<Record<Campo, number>>;

export type Foto = {
  id: string;
  medicion_id: string;
  ruta: string;
  vista: "frente" | "perfil" | "espalda";
  url?: string; // URL firmada temporal
};

export const VISTAS = [
  { key: "frente", label: "Frente" },
  { key: "perfil", label: "Perfil" },
  { key: "espalda", label: "Espalda" },
] as const;

export function sumarDias(iso: string, dias: number) {
  const [a, m, d] = iso.split("-").map(Number);
  const f = new Date(a, m - 1, d + dias);
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
}

export function hoyISO() {
  return sumarDias(new Date().toLocaleDateString("sv-SE"), 0);
}

// ---------- Datos de la versión 1 (localStorage) ----------
// Solo se usan para ofrecer importarlos a la cuenta.

const CLAVE_LOCAL = "anfora:v1";

export function leerLocal(): Datos | null {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE_LOCAL) ?? "null") as Datos | null;
    return d && Array.isArray(d.registros) && d.registros.length > 0 ? d : null;
  } catch {
    return null;
  }
}

export function borrarLocal() {
  localStorage.removeItem(CLAVE_LOCAL);
}

// ---------- Indicadores ----------

export type Indicador = {
  nombre: string;
  valor: number;
  formato: string;
  referencia: string;
  descripcion: string;
};

export function calcularIndicadores(r: Registro, altura?: number): Indicador[] {
  const out: Indicador[] = [];
  if (r.peso && altura) {
    const imc = r.peso / (altura / 100) ** 2;
    out.push({
      nombre: "IMC",
      valor: imc,
      formato: imc.toFixed(1),
      referencia: "OMS: 18,5–24,9",
      descripcion: "Peso / altura². No distingue músculo de grasa.",
    });
  }
  if (r.cintura && r.cadera) {
    const icc = r.cintura / r.cadera;
    out.push({
      nombre: "Cintura-cadera",
      valor: icc,
      formato: icc.toFixed(2),
      referencia: "OMS mujeres: < 0,85",
      descripcion: "Cómo se distribuye el volumen entre cintura y cadera.",
    });
  }
  if (r.cintura && altura) {
    const ica = r.cintura / altura;
    out.push({
      nombre: "Cintura-altura",
      valor: ica,
      formato: ica.toFixed(2),
      referencia: "Referencia común: < 0,50",
      descripcion: "La cintura idealmente mide menos de la mitad de tu altura.",
    });
    const rfm = 76 - 20 * (altura / r.cintura);
    out.push({
      nombre: "% grasa (RFM)",
      valor: rfm,
      formato: `${rfm.toFixed(0)} %`,
      referencia: "Estimación, no medición",
      descripcion: "Fórmula Relative Fat Mass: 76 − 20 × altura / cintura.",
    });
  }
  return out;
}

export function formatearFecha(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
