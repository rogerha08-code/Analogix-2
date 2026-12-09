import { useMemo, useSyncExternalStore } from "react";
import type { Product } from "@/lib/catalog";
import { fromDop } from "@/lib/currency";
import { reportDbError, supabase, syncWrite } from "@/lib/supabase";

/*
 * DATOS DEL ADMINISTRADOR
 * -----------------------
 * Lo que el administrador cambia desde /admin (precios, ofertas, productos ocultos, celulares nuevos, stock)
 * se guarda en la base de datos y se aplica encima de los catálogos, para todos los visitantes.
 *
 * STOCK: cada producto tiene existencias. Si el administrador define un stock, se usa ese número;
 * si no, el producto arranca con un stock inicial automático (`defaultStock`) y se va descontando con cada compra
 * (el descuento lo hace la base de datos al confirmar el pedido, ver `placeOrder` en sales.ts).
 */

export type CategoryKey = "iphones" | "samsung" | "android" | "xiaomi" | "tablets" | "relojes" | "consolas" | "audifonos" | "inicio";
export const CATEGORY_LABEL: Record<CategoryKey, string> = {
  iphones: "iPhone", samsung: "Samsung", android: "Android", xiaomi: "Xiaomi", tablets: "Tablets", relojes: "Relojes", consolas: "Consolas", audifonos: "Audífonos", inicio: "Inicio",
};
/** Categorías donde el administrador puede agregar productos nuevos. */
export const ADDABLE_CATEGORIES: CategoryKey[] = ["iphones", "samsung", "android", "xiaomi", "tablets", "relojes", "consolas", "audifonos"];

export type Snapshot = { name: string; image: string | null; brand: string; colors: string[]; description: string; storage?: number[] };
/** Cambios sobre un producto existente. Los precios van en pesos dominicanos. */
/** `tiers`: precio exacto (RD$) por tamaño de almacenamiento, p. ej. { "256": 42000 }. */
export type Override = { priceDop?: number | null; oldPriceDop?: number | null; hidden?: boolean; stock?: number | null; tiers?: Record<string, number>; snap?: Snapshot };
export type CustomProduct = {
  id: string; category: CategoryKey; name: string; image: string | null; storage: number[]; colors: string[]; description: string;
  priceDop: number; oldPriceDop: number | null; stock: number | null; tiers?: Record<string, number>; hidden?: boolean; createdAt: string;
};
/** `sold`: unidades vendidas de los productos que usan el stock inicial automático (id → unidades). */
export type AdminData = { overrides: Record<string, Override>; custom: CustomProduct[]; sold?: Record<string, number> };

/*
 * Se guarda en Supabase (tablas product_overrides, custom_products y product_sold). Los cambios se ven al instante en
 * pantalla y se envían a la base de datos en segundo plano; solo el administrador puede escribirlos (reglas RLS).
 * Para quitar un precio o una oferta de un producto base se usa 0 en la base de datos (significa "sin precio").
 */
const EMPTY: AdminData = { overrides: {}, custom: [], sold: {} };
let data: AdminData = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

type OverrideRow = { product_id: string; price_dop: number | null; old_price_dop: number | null; hidden: boolean; stock: number | null; tiers: Record<string, number> | null; snap: Snapshot | null };
type CustomRow = {
  id: string; category: CategoryKey; name: string; image: string | null; storage: number[] | null; colors: string[] | null; description: string | null;
  price_dop: number; old_price_dop: number | null; stock: number | null; tiers: Record<string, number> | null; hidden: boolean; created_at: string;
};
type SoldRow = { product_id: string; units: number };

const num = (v: number | string | null | undefined) => (v === null || v === undefined ? null : Number(v));
const priceOut = (v: number | null | undefined) => (v === undefined ? null : v === null ? 0 : v);
const priceIn = (v: number | string | null) => (v === null ? undefined : Number(v) === 0 ? null : Number(v));

function rowToOverride(r: OverrideRow): Override {
  const o: Override = { hidden: !!r.hidden };
  const price = priceIn(r.price_dop); if (price !== undefined) o.priceDop = price;
  const old = priceIn(r.old_price_dop); if (old !== undefined) o.oldPriceDop = old;
  if (r.stock !== null && r.stock !== undefined) o.stock = Number(r.stock);
  if (r.tiers && Object.keys(r.tiers).length) o.tiers = r.tiers;
  if (r.snap) o.snap = r.snap;
  return o;
}
const overrideToRow = (id: string, o: Override): OverrideRow => ({
  product_id: id, price_dop: priceOut(o.priceDop), old_price_dop: priceOut(o.oldPriceDop), hidden: !!o.hidden,
  stock: typeof o.stock === "number" ? o.stock : null, tiers: o.tiers ?? {}, snap: o.snap ?? null,
});
const rowToCustom = (r: CustomRow): CustomProduct => ({
  id: r.id, category: r.category, name: r.name, image: r.image, storage: r.storage ?? [], colors: r.colors ?? [], description: r.description ?? "",
  priceDop: Number(r.price_dop), oldPriceDop: num(r.old_price_dop), stock: num(r.stock),
  ...(r.tiers && Object.keys(r.tiers).length ? { tiers: r.tiers } : {}), hidden: !!r.hidden, createdAt: r.created_at,
});
const customToRow = (c: CustomProduct): CustomRow => ({
  id: c.id, category: c.category, name: c.name, image: c.image, storage: c.storage, colors: c.colors, description: c.description,
  price_dop: c.priceDop, old_price_dop: c.oldPriceDop, stock: c.stock, tiers: c.tiers ?? {}, hidden: !!c.hidden, created_at: c.createdAt,
});

/** Vuelve a leer de la base de datos los precios, productos nuevos y unidades vendidas. */
export async function refreshAdminData() {
  if (typeof window === "undefined") return;
  try {
    const [o, c, s] = await Promise.all([
      supabase.from("product_overrides").select("*"),
      supabase.from("custom_products").select("*").order("created_at", { ascending: false }),
      supabase.from("product_sold").select("*"),
    ]);
    if (o.error || c.error || s.error) { console.error("[Supabase] No se pudo leer el catálogo", o.error ?? c.error ?? s.error); return; }
    const overrides: Record<string, Override> = {};
    for (const r of (o.data ?? []) as OverrideRow[]) overrides[r.product_id] = rowToOverride(r);
    const sold: Record<string, number> = {};
    for (const r of (s.data ?? []) as SoldRow[]) sold[r.product_id] = Number(r.units);
    data = { overrides, custom: ((c.data ?? []) as CustomRow[]).map(rowToCustom), sold };
    listeners.forEach(l => l());
  } catch (e) { console.error("[Supabase] No se pudo leer el catálogo", e); }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  void refreshAdminData();
  // Al volver a la pestaña se actualiza el stock por si otro cliente compró mientras tanto.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void refreshAdminData(); });
}
function commit(next: AdminData) { data = next; listeners.forEach(l => l()); }
function subscribe(l: () => void) { load(); listeners.add(l); return () => { listeners.delete(l); }; }
export function getAdminData() { load(); return data; }
export function useAdminData() { return useSyncExternalStore(subscribe, () => { load(); return data; }, () => EMPTY); }

/* ---------- Acciones ---------- */
const write = (label: string, op: PromiseLike<{ error: unknown }>) => syncWrite(label, op, () => void refreshAdminData());

export function saveOverride(id: string, patch: Override) {
  load();
  const merged = { ...data.overrides[id], ...patch };
  commit({ ...data, overrides: { ...data.overrides, [id]: merged } });
  write("No se pudo guardar el cambio", supabase.from("product_overrides").upsert(overrideToRow(id, merged), { onConflict: "product_id" }));
  return true;
}
export function removeOverride(id: string) {
  load();
  const o = { ...data.overrides }; delete o[id];
  commit({ ...data, overrides: o });
  write("No se pudo quitar el cambio", supabase.from("product_overrides").delete().eq("product_id", id));
  return true;
}
export function saveCustom(p: CustomProduct) {
  load();
  const exists = data.custom.some(c => c.id === p.id);
  commit({ ...data, custom: exists ? data.custom.map(c => (c.id === p.id ? p : c)) : [p, ...data.custom] });
  write("No se pudo guardar el producto", supabase.from("custom_products").upsert(customToRow(p), { onConflict: "id" }));
  return true;
}
export function deleteCustom(id: string) {
  load();
  commit({ ...data, custom: data.custom.filter(c => c.id !== id) });
  write("No se pudo eliminar el producto", supabase.from("custom_products").delete().eq("id", id));
  return true;
}

/** Reemplaza TODO el catálogo editable en la base de datos (restaurar copia o volver al original). */
async function replaceRemote(next: AdminData) {
  const steps = [
    supabase.from("product_overrides").delete().neq("product_id", ""),
    supabase.from("custom_products").delete().neq("id", ""),
    supabase.from("product_sold").delete().neq("product_id", ""),
  ];
  for (const step of steps) { const { error } = await step; if (error) throw error; }
  const ov = Object.entries(next.overrides).map(([id, o]) => overrideToRow(id, o));
  if (ov.length) { const { error } = await supabase.from("product_overrides").insert(ov); if (error) throw error; }
  if (next.custom.length) { const { error } = await supabase.from("custom_products").insert(next.custom.map(customToRow)); if (error) throw error; }
  const sold = Object.entries(next.sold ?? {}).filter(([, n]) => n > 0).map(([product_id, units]) => ({ product_id, units }));
  if (sold.length) { const { error } = await supabase.from("product_sold").insert(sold); if (error) throw error; }
}
function replaceAll(next: AdminData) {
  commit(next);
  replaceRemote(next).catch((e: unknown) => { reportDbError("No se pudo guardar el catálogo", e); void refreshAdminData(); });
}
export function resetAdminData() { load(); replaceAll({ overrides: {}, custom: [], sold: {} }); return true; }
export function exportAdminBackup() { load(); return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2); }
export function importAdminBackup(json: string): { ok: true } | { ok: false; error: string } {
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== "object" || typeof v.overrides !== "object" || !Array.isArray(v.custom)) return { ok: false, error: "El archivo no es una copia válida" };
    load(); replaceAll({ overrides: v.overrides, custom: v.custom, sold: v.sold && typeof v.sold === "object" ? v.sold : {} }); return { ok: true };
  } catch { return { ok: false, error: "El archivo no es un JSON válido" }; }
}
/* ---------- Stock ---------- */

/** Los ofertas del inicio usan el id `admin-<id>`; el stock es el del producto original. */
export const baseId = (id: string) => (id.startsWith("admin-") ? id.slice(6) : id);

/** Stock inicial automático (entre 5 y 20 unidades, estable para cada producto) cuando el administrador no definió uno. */
export function defaultStock(id: string) {
  let h = 2166136261;
  for (const ch of baseId(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return 5 + ((h >>> 0) % 16);
}

/** Unidades disponibles de un producto: el stock del administrador o, si no hay, el inicial menos lo vendido. */
export function stockOf(id: string, d: AdminData): number {
  const key = baseId(id);
  const custom = d.custom.find(c => c.id === key);
  if (custom && typeof custom.stock === "number") return Math.max(0, custom.stock);
  const o = d.overrides[key];
  if (o && typeof o.stock === "number") return Math.max(0, o.stock);
  return Math.max(0, defaultStock(key) - (d.sold?.[key] ?? 0));
}
export function getStock(id: string) { load(); return stockOf(id, data); }
export function useStock(id: string) { const d = useAdminData(); return stockOf(id, d); }

/** Unidades pedidas de cada producto (suma de todas sus variantes de color/almacenamiento). */
export function unitsById(items: { id: string; qty: number }[]) {
  const m = new Map<string, number>();
  for (const it of items) m.set(baseId(it.id), (m.get(baseId(it.id)) ?? 0) + it.qty);
  return m;
}

/** Devuelve los productos del pedido que piden más unidades de las que hay disponibles. */
export function findStockProblems(items: { id: string; name: string; qty: number }[]) {
  load();
  const need = unitsById(items);
  const out: { id: string; name: string; available: number; requested: number }[] = [];
  for (const [id, requested] of need) {
    const available = stockOf(id, data);
    if (requested > available) out.push({ id, name: items.find(i => baseId(i.id) === id)?.name ?? id, available, requested });
  }
  return out;
}

/* ---------- Aplicar los cambios del admin a un catálogo ---------- */
type BaseItem = { id: string; name: string; price: number | null; oldPrice: number | null };

/** Convierte un producto nuevo del admin al formato de los catálogos (precios en USD base). */
function customToItem(c: CustomProduct) {
  return {
    id: c.id, name: c.name, image: c.image, storage: c.storage, colors: c.colors, chip: null, screen: null, fiveG: null, source: null,
    price: fromDop(c.priceDop), oldPrice: c.oldPriceDop === null ? null : fromDop(c.oldPriceDop), description: c.description,
    ...(c.tiers && Object.keys(c.tiers).length ? { storagePrices: c.tiers } : {}),
  };
}

/** Aplica precios, ofertas y productos ocultos del admin y agrega los productos nuevos de la categoría. */
export function applyAdmin<T extends BaseItem>(category: CategoryKey, items: T[], d: AdminData, includeCustom = true): T[] {
  const out: T[] = [];
  for (const it of items) {
    const o = d.overrides[it.id];
    if (!o) { out.push(it); continue; }
    if (o.hidden) continue;
    const price = o.priceDop !== undefined ? (o.priceDop === null ? null : fromDop(o.priceDop)) : it.price;
    const oldPrice = o.oldPriceDop !== undefined ? (o.oldPriceDop === null ? null : fromDop(o.oldPriceDop)) : it.oldPrice;
    const next: Record<string, unknown> = { ...it, price, oldPrice };
    if (o.tiers && Object.keys(o.tiers).length) next["storagePrices"] = o.tiers;
    if ("offer" in it) next["offer"] = price !== null && oldPrice !== null && oldPrice > price;
    out.push(next as unknown as T);
  }
  if (includeCustom) for (const c of d.custom) if (c.category === category && !c.hidden) out.push(customToItem(c) as unknown as T);
  return out;
}

/** Hook: catálogo con los cambios del administrador aplicados. */
export function useCatalogItems<T extends BaseItem>(category: CategoryKey, items: T[], includeCustom = true): T[] {
  const d = useAdminData();
  return useMemo(() => applyAdmin(category, items, d, includeCustom), [category, items, d, includeCustom]);
}

/** Ofertas creadas por el admin (sobre cualquier producto o productos nuevos) para mostrarlas en el inicio. */
export function adminOfferProducts(d: AdminData): Product[] {
  const out: Product[] = [];
  for (const [id, o] of Object.entries(d.overrides)) {
    if (o.hidden || !o.snap || !o.snap.image || o.priceDop == null || o.oldPriceDop == null || o.oldPriceDop <= o.priceDop) continue;
    out.push({ id: `admin-${id}`, name: o.snap.name, brand: o.snap.brand, image: o.snap.image, price: fromDop(o.priceDop), oldPrice: fromDop(o.oldPriceDop), offer: true, description: o.snap.description, colors: o.snap.colors.length ? o.snap.colors : ["Negro"], ...(o.snap.storage?.length ? { storage: o.snap.storage } : {}), ...(o.tiers && Object.keys(o.tiers).length ? { storagePrices: o.tiers } : {}) });
  }
  for (const c of d.custom) {
    if (c.hidden || !c.image || c.oldPriceDop === null || c.oldPriceDop <= c.priceDop) continue;
    out.push({ id: c.id, name: c.name, brand: CATEGORY_LABEL[c.category].toUpperCase(), image: c.image, price: fromDop(c.priceDop), oldPrice: fromDop(c.oldPriceDop), offer: true, description: c.description, colors: c.colors.length ? c.colors : ["Negro"], ...(c.storage.length ? { storage: c.storage } : {}), ...(c.tiers && Object.keys(c.tiers).length ? { storagePrices: c.tiers } : {}) });
  }
  return out;
}
