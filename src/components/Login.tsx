"use client";

import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

export default function Login({ sb }: { sb: SupabaseClient }) {
  const [estado, setEstado] = useState<"inicio" | "enviando" | "enviado">("inicio");
  const [error, setError] = useState("");

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setEstado("enviando");
    setError("");
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setError(error.message);
      setEstado("inicio");
    } else {
      setEstado("enviado");
    }
  }

  return (
    <main className="mx-auto grid min-h-full w-full max-w-md content-center gap-6 px-4 py-16">
      <header className="grid gap-2 text-center">
        <h1 className="font-serif text-5xl text-arcilla-900">Ánfora</h1>
        <p className="text-stone-600">Tus medidas, centímetro a centímetro.</p>
      </header>

      <section className="rounded-2xl border border-arcilla-100 bg-white/70 p-6 shadow-sm">
        {estado === "enviado" ? (
          <div className="grid gap-2 text-center">
            <p className="font-serif text-xl text-arcilla-900">Revisa tu correo ✉️</p>
            <p className="text-sm text-stone-600">
              Te enviamos un enlace para entrar. Ábrelo en este mismo navegador.
            </p>
            <button onClick={() => setEstado("inicio")} className="mt-2 text-sm text-arcilla-700 underline">
              Usar otro correo
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="grid gap-3">
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-stone-600">Tu correo</span>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                className="w-full rounded-lg border border-arcilla-200 bg-white px-3 py-2 outline-none focus:border-arcilla-500 focus:ring-2 focus:ring-arcilla-200"
              />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              disabled={estado === "enviando"}
              className="rounded-lg bg-arcilla-600 px-4 py-2.5 font-medium text-white transition hover:bg-arcilla-700 disabled:opacity-60"
            >
              {estado === "enviando" ? "Enviando…" : "Entrar con enlace mágico"}
            </button>
            <p className="text-center text-xs text-stone-500">Sin contraseñas: te llega un enlace al correo.</p>
          </form>
        )}
      </section>
    </main>
  );
}
