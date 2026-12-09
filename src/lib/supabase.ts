import { createClient } from "@supabase/supabase-js";
import { toast } from "sonner";

/*
 * CONEXIÓN CON SUPABASE
 * ---------------------
 * La URL y la clave "publishable" son PÚBLICAS por diseño (van en el navegador); la seguridad real la ponen las reglas
 * RLS de la base de datos (supabase_schema.sql). NUNCA pongas aquí la clave service_role ni la contraseña de la base de datos.
 * Para cambiarlas sin tocar el código, define VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY (ver .env.example).
 */
const env = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {});

export const SUPABASE_URL = env["VITE_SUPABASE_URL"] || "https://dxodsjvyvwisysftlmtj.supabase.co";
export const SUPABASE_KEY = env["VITE_SUPABASE_PUBLISHABLE_KEY"] || "sb_publishable_kYvJhZ9hPLi1SZ-2wq2ySA_us7uK7lN";

const browser = typeof window !== "undefined";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: browser, autoRefreshToken: browser, detectSessionInUrl: browser },
});

/** Mensaje legible para el cliente a partir de un error de Supabase o de red. */
export function friendlyError(error: unknown, fallback = "Algo salió mal. Intenta de nuevo."): string {
  const msg = typeof error === "string" ? error : error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : "";
  if (!msg) return fallback;
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) return "No se pudo conectar con la tienda. Revisa tu internet e intenta de nuevo.";
  return msg;
}

/** Avisa de un error de la base de datos (se ve en pantalla y en la consola). */
export function reportDbError(context: string, error: unknown) {
  console.error(`[Supabase] ${context}`, error);
  if (browser) toast.error(`${context}: ${friendlyError(error)}`);
}

/** Ejecuta una escritura en segundo plano; si falla avisa y llama a `onFail` (para volver a leer los datos reales). */
export function syncWrite(context: string, op: PromiseLike<{ error: unknown }>, onFail?: () => void) {
  Promise.resolve(op).then(
    ({ error }) => { if (error) { reportDbError(context, error); onFail?.(); } },
    (e: unknown) => { reportDbError(context, e); onFail?.(); },
  );
}
