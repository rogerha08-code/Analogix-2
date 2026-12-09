import { useSyncExternalStore } from "react";
import { supabase, syncWrite } from "@/lib/supabase";

/*
 * DATOS DEL NEGOCIO (Supabase, tabla store_info)
 * ---------------------------------
 * Los edita el administrador en /admin → Mi negocio y se muestran en la página /contacto, el pie del inicio
 * y como dirección de «Recogida en tienda».
 */
export type StoreInfo = {
  name: string; about: string; address: string; hours: string;
  phone: string; whatsapp: string; email: string; instagram: string; facebook: string;
};

/** TODO: reemplaza por el número real de la tienda (10 dígitos, ej. 809-555-1234). */
const STORE_PHONE = "809-000-0000";

export const DEFAULT_STORE_INFO: StoreInfo = {
  name: "AnalogixTech",
  about: "Somos AnalogixTech, una tienda dominicana de tecnología especializada en celulares, tablets, relojes inteligentes, audífonos y consolas.\n\nNuestro objetivo es que compres con confianza: precios claros en pesos dominicanos, opciones de almacenamiento para cada presupuesto y atención cercana antes y después de tu compra.",
  address: "Tienda AnalogixTech · San Pedro de Macorís",
  hours: "Lunes a sábado: 9:00 a. m. – 6:00 p. m.\nDomingo: cerrado",
  // Teléfono de la tienda: cámbialo aquí por el número real (o desde /admin → Mi negocio).
  phone: STORE_PHONE, whatsapp: "", email: "AnalogixTech@gmail.com", instagram: "AnalogixTech-RD", facebook: "AnalogixTech-RD",
};

let info: StoreInfo = DEFAULT_STORE_INFO;
let loaded = false;
const listeners = new Set<() => void>();

const FIELDS: (keyof StoreInfo)[] = ["name", "about", "address", "hours", "phone", "whatsapp", "email", "instagram", "facebook"];

/** Vuelve a leer los datos del negocio de la base de datos. */
export async function refreshStoreInfo() {
  if (typeof window === "undefined") return;
  try {
    const { data, error } = await supabase.from("store_info").select("*").eq("id", 1).maybeSingle();
    if (error) { console.error("[Supabase] No se pudieron leer los datos del negocio", error); return; }
    if (data && typeof data === "object") {
      const row = data as Record<string, unknown>;
      const next = { ...DEFAULT_STORE_INFO };
      for (const k of FIELDS) if (typeof row[k] === "string") next[k] = row[k] as string;
      info = next;
      listeners.forEach(l => l());
    }
  } catch (e) { console.error("[Supabase] No se pudieron leer los datos del negocio", e); }
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  void refreshStoreInfo();
}
function subscribe(l: () => void) { load(); listeners.add(l); return () => { listeners.delete(l); }; }
export function getStoreInfo() { load(); return info; }
export function useStoreInfo() { return useSyncExternalStore(subscribe, () => { load(); return info; }, () => DEFAULT_STORE_INFO); }
/** Guarda los datos del negocio (solo el administrador puede; lo decide la base de datos). */
export function saveStoreInfo(next: StoreInfo) {
  load();
  info = next;
  listeners.forEach(l => l());
  syncWrite("No se pudieron guardar los datos del negocio", supabase.from("store_info").upsert({ id: 1, ...next }, { onConflict: "id" }), () => void refreshStoreInfo());
  return true;
}

/** Solo dígitos para enlaces tel: y wa.me (si son 10 dígitos de RD se antepone el 1). */
export const phoneDigits = (v: string) => { const d = v.replace(/\D/g, ""); return d.length === 10 ? `1${d}` : d; };
export const mapsEmbedUrl = (address: string) => `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
export const mapsLinkUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
