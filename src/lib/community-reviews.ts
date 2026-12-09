import { useSyncExternalStore } from "react";
import { onAccountChange } from "@/lib/account";
import { friendlyError, reportDbError, supabase } from "@/lib/supabase";

/*
 * RESEÑAS DE CLIENTES (Supabase)
 * ------------------------------
 * Cada compra confirmada genera un código (AX-12345678). Con ese código, y con la sesión iniciada,
 * el cliente puede reseñar los productos de ESA compra, una sola vez por producto.
 * El código se valida en la base de datos (funciones check_purchase_code y submit_review), así que funciona
 * desde cualquier dispositivo y nadie puede reseñar con una compra ajena.
 */

export type CustomerReview = { id: string; product: string; rating: number; text: string; author: string; account: string; createdAt: string };
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export const REVIEW_MIN = 10;
export const REVIEW_MAX = 300;

let reviews: CustomerReview[] = [];
let loaded = false;
const EMPTY: CustomerReview[] = [];
const listeners = new Set<() => void>();

type ReviewRow = { id: string; product: string; rating: number; text: string; author: string; user_id: string | null; created_at: string };
const rowToReview = (r: ReviewRow): CustomerReview => ({ id: r.id, product: r.product, rating: Number(r.rating), text: r.text, author: r.author, account: r.user_id ?? "", createdAt: r.created_at });

/** Vuelve a leer las reseñas publicadas (las más nuevas primero). */
export async function refreshReviews() {
  if (typeof window === "undefined") return;
  try {
    const { data, error } = await supabase.from("reviews").select("id, product, rating, text, author, user_id, created_at").order("created_at", { ascending: false }).limit(500);
    if (error) { console.error("[Supabase] No se pudieron leer las reseñas", error); return; }
    reviews = ((data ?? []) as ReviewRow[]).map(rowToReview);
    listeners.forEach(l => l());
  } catch (e) { console.error("[Supabase] No se pudieron leer las reseñas", e); }
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  void refreshReviews();
  onAccountChange(() => { void refreshReviews(); });
}
function subscribe(l: () => void) { load(); listeners.add(l); return () => { listeners.delete(l); }; }

/** "ax 1234 5678", "ax-12345678" y "AX12345678" son el mismo código. */
export function normalizeCode(value: string) {
  const v = value.toUpperCase().replace(/\s+/g, "");
  const m = /^AX-?(\d{8})$/.exec(v);
  return m ? `AX-${m[1]}` : v;
}

/** "María Pérez Gómez" → "María P." (no se publica el apellido completo). */
export function publicAuthor(fullName: string, fallback = "Cliente") {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0).toUpperCase() : "";
  return last ? `${parts[0]} ${last}.` : parts[0]!;
}

/** Comprueba un código de compra de la cuenta con sesión y devuelve los productos que aún no ha reseñado. */
export async function checkPurchaseCode(rawCode: string): Promise<Result<{ code: string; products: string[] }>> {
  try {
    const { data, error } = await supabase.rpc("check_purchase_code", { p_code: rawCode });
    if (error) return { ok: false, error: friendlyError(error, "No se pudo verificar el código") };
    const r = data as { ok: boolean; error?: string; code?: string; products?: string[] } | null;
    if (!r || !r.ok) return { ok: false, error: r?.error ?? "No se pudo verificar el código" };
    return { ok: true, code: r.code ?? normalizeCode(rawCode), products: r.products ?? [] };
  } catch (e) { return { ok: false, error: friendlyError(e, "No se pudo verificar el código") }; }
}

export async function submitReview(input: { code: string; product: string; rating: number; text: string }): Promise<Result<{ review: CustomerReview }>> {
  // Mismas reglas que la base de datos, para avisar al instante sin esperar la respuesta.
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return { ok: false, error: "Elige de 1 a 5 estrellas." };
  const text = input.text.trim().replace(/\s+/g, " ");
  if (text.length < REVIEW_MIN) return { ok: false, error: `Escribe al menos ${REVIEW_MIN} caracteres.` };
  if (text.length > REVIEW_MAX) return { ok: false, error: `Máximo ${REVIEW_MAX} caracteres.` };
  try {
    const { data, error } = await supabase.rpc("submit_review", { p_code: input.code, p_product: input.product, p_rating: input.rating, p_text: text });
    if (error) return { ok: false, error: friendlyError(error, "No se pudo publicar tu reseña") };
    const r = data as { ok: boolean; error?: string; review?: ReviewRow } | null;
    if (!r || !r.ok || !r.review) return { ok: false, error: r?.error ?? "No se pudo publicar tu reseña" };
    const review = rowToReview(r.review);
    reviews = [review, ...reviews.filter(x => x.id !== review.id)];
    listeners.forEach(l => l());
    void refreshReviews();
    return { ok: true, review };
  } catch (e) { return { ok: false, error: friendlyError(e, "No se pudo publicar tu reseña") }; }
}

/** Borra una reseña (solo su autora o el administrador pueden; lo decide la base de datos). */
export function deleteReview(id: string) {
  load();
  reviews = reviews.filter(r => r.id !== id);
  listeners.forEach(l => l());
  Promise.resolve(supabase.from("reviews").delete().eq("id", id)).then(
    ({ error }) => { if (error) { reportDbError("No se pudo borrar la reseña", error); void refreshReviews(); } },
    (e: unknown) => { reportDbError("No se pudo borrar la reseña", e); void refreshReviews(); },
  );
}

/** Todas las reseñas publicadas (las más nuevas primero). */
export function useCustomerReviews(): CustomerReview[] {
  return useSyncExternalStore(subscribe, () => { load(); return reviews; }, () => EMPTY);
}
