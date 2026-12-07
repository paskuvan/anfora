import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** null si faltan las variables de entorno (ver README). */
export const supabase: SupabaseClient | null =
  url && clave
    ? createClient(url, clave, {
        auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true },
      })
    : null;
