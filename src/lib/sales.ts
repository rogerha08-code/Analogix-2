import { useSyncExternalStore } from "react";
import { onAccountChange } from "@/lib/account";
import { refreshAdminData } from "@/lib/admin-store";
import { friendlyError, reportDbError, supabase, syncWrite } from "@/lib/supabase";

/*
 * VENTAS Y PEDIDOS (Supabase)
 * ---------------------------
 * Cada compra confirmada en el checkout se guarda en las tablas orders / order_items para el Panel de administrador
 * (gráficos, pedidos). El administrador ve todos los pedidos; cada cliente solo los suyos.
 */

export type SaleStatus = "pendiente" | "preparando" | "enviado" | "entregado" | "cancelado";
export const SALE_STATUSES: SaleStatus[] = ["pendiente", "preparando", "enviado", "entregado", "cancelado"];
export type SaleItem = { id: string; name: string; qty: number; unitDop: number };
export type Sale = {
  code: string; createdAt: string; customer: string; correo: string | null;
  items: SaleItem[]; totalDop: number;
  payment: "tarjeta" | "contra-entrega"; delivery: "domicilio" | "tienda"; provincia: string;
  status: SaleStatus; demo?: boolean;
};

let sales: Sale[] = [];
let userId: string | null = null;
const EMPTY: Sale[] = [];
const listeners = new Set<() => void>();

type OrderRow = {
  code: string; created_at: string; customer: string; correo: string | null; total_dop: number | string; payment: Sale["payment"]; delivery: Sale["delivery"];
  provincia: string; status: SaleStatus; demo: boolean;
  order_items: { product_id: string; name: string; qty: number; unit_dop: number | string }[] | null;
};
const SELECT = "code, created_at, customer, correo, total_dop, payment, delivery, provincia, status, demo, order_items(product_id, name, qty, unit_dop)";

const rowToSale = (r: OrderRow): Sale => ({
  code: r.code, createdAt: r.created_at, customer: r.customer, correo: r.correo,
  items: (r.order_items ?? []).map(i => ({ id: i.product_id, name: i.name, qty: Number(i.qty), unitDop: Number(i.unit_dop) })),
  totalDop: Number(r.total_dop), payment: r.payment, delivery: r.delivery, provincia: r.provincia ?? "", status: r.status,
  ...(r.demo ? { demo: true } : {}),
});

function set(next: Sale[]) { sales = next; listeners.forEach(l => l()); }

/** Lee los pedidos: el administrador ve todos; un cliente solo los suyos (lo decide la base de datos). */
export async function refreshSales() {
  if (typeof window === "undefined") return;
  try {
    const out: Sale[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("orders").select(SELECT).order("created_at", { ascending: false }).range(from, from + 999);
      if (error) { console.error("[Supabase] No se pudieron leer los pedidos", error); return; }
      const rows = (data ?? []) as OrderRow[];
      out.push(...rows.map(rowToSale));
      if (rows.length < 1000) break;
    }
    set(out);
  } catch (e) { console.error("[Supabase] No se pudieron leer los pedidos", e); }
}

let watching = false;
function watchAccount() {
  if (watching || typeof window === "undefined") return;
  watching = true;
  // Al cerrar sesión o cambiar de usuario se borran los pedidos de la memoria (equipos compartidos).
  onAccountChange(user => {
    const id = user?.id ?? null;
    if (id === userId) return;
    userId = id;
    set(EMPTY);
    if (id && listeners.size > 0) void refreshSales();
  });
}
function subscribe(l: () => void) {
  watchAccount();
  listeners.add(l);
  if (listeners.size === 1) void refreshSales();
  return () => { listeners.delete(l); };
}

const write = (label: string, op: PromiseLike<{ error: unknown }>) => syncWrite(label, op, () => void refreshSales());

export function setSaleStatus(code: string, status: SaleStatus) {
  set(sales.map(s => (s.code === code ? { ...s, status } : s)));
  write("No se pudo cambiar el estado del pedido", supabase.from("orders").update({ status }).eq("code", code));
}

async function insertDemo(list: Sale[]) {
  if (list.length === 0) return;
  const { error } = await supabase.from("orders").insert(list.map(s => ({
    code: s.code, user_id: null, customer: s.customer, correo: s.correo, delivery: s.delivery, payment: s.payment, provincia: s.provincia,
    status: s.status, total_dop: s.totalDop, demo: true, created_at: s.createdAt,
  })));
  if (error) throw error;
  const items = list.flatMap(s => s.items.map(i => ({ order_code: s.code, product_id: i.id, name: i.name, qty: i.qty, unit_dop: i.unitDop })));
  if (items.length) { const r = await supabase.from("order_items").insert(items); if (r.error) throw r.error; }
}
/** Reemplaza las ventas de ejemplo (demo) por una lista nueva. Las ventas reales no se tocan. */
export function replaceDemoSales(list: Sale[]) {
  set([...list.map(s => ({ ...s, demo: true })), ...sales.filter(s => !s.demo)]);
  (async () => {
    const del = await supabase.from("orders").delete().eq("demo", true);
    if (del.error) throw del.error;
    await insertDemo(list);
  })().catch((e: unknown) => { reportDbError("No se pudieron cargar los ejemplos", e); void refreshSales(); });
}
export function clearDemoSales() {
  set(sales.filter(s => !s.demo));
  write("No se pudieron quitar los ejemplos", supabase.from("orders").delete().eq("demo", true));
}
/** Borra todos los pedidos (y, con ellos, las reseñas ligadas a esos pedidos). */
export function clearAllSales() {
  set([]);
  write("No se pudieron borrar las ventas", supabase.from("orders").delete().neq("code", ""));
}
export function getSales() { watchAccount(); return sales; }
export function useSales() {
  return useSyncExternalStore(subscribe, () => sales, () => EMPTY);
}

/* ---------- Confirmar una compra ---------- */

export type PlaceOrderInput = {
  items: { id: string; name: string; qty: number; unitDop: number; color?: string; storage?: string }[];
  customer: string; telefono: string; direccion: string; provincia: string; municipio: string;
  delivery: Sale["delivery"]; payment: Sale["payment"]; totalDop: number;
};

/**
 * Registra la compra en la base de datos (función place_order): comprueba el stock, lo descuenta y guarda el pedido
 * en un solo paso, así que dos clientes no pueden comprar la misma última unidad. Devuelve el código AX-########.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  try {
    const { data, error } = await supabase.rpc("place_order", {
      p_items: input.items.map(i => ({ id: i.id, name: i.name, qty: i.qty, unit_dop: i.unitDop, color: i.color ?? "", storage: i.storage ?? "" })),
      p_customer: input.customer, p_telefono: input.telefono, p_direccion: input.direccion, p_provincia: input.provincia, p_municipio: input.municipio,
      p_delivery: input.delivery, p_payment: input.payment, p_total_dop: input.totalDop,
    });
    if (error) {
      void refreshAdminData(); // el stock mostrado pudo quedar desactualizado
      return { ok: false, error: friendlyError(error, "No se pudo registrar tu pedido") };
    }
    void refreshAdminData();
    void refreshSales();
    return { ok: true, code: String(data) };
  } catch (e) { return { ok: false, error: friendlyError(e, "No se pudo registrar tu pedido") }; }
}

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
export function salesToCSV(list: Sale[]) {
  const head = ["Código", "Fecha", "Cliente", "Correo", "Productos", "Total RD$", "Pago", "Entrega", "Provincia", "Estado"];
  const rows = list.map(s => [s.code, s.createdAt, s.customer, s.correo ?? "", s.items.map(i => `${i.qty}x ${i.name}`).join(" | "), s.totalDop, s.payment, s.delivery, s.provincia, s.status]);
  return [head, ...rows].map(r => r.map(csvCell).join(",")).join("\n");
}

/** Generador pseudoaleatorio con semilla (para que las ventas de ejemplo sean estables). */
function mulberry32(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NAMES = ["María Pérez", "Juan Rodríguez", "Ana Gómez", "Carlos Medina", "Luisa Santos", "Pedro Martínez", "Rosa Peña", "Miguel Díaz", "Carmen Ruiz", "José Almonte"];
const PROVINCES = ["Distrito Nacional", "Santo Domingo", "Santiago", "La Altagracia", "San Cristóbal", "La Vega", "Puerto Plata", "San Pedro de Macorís"];

/** Ventas de ejemplo de los últimos `days` días usando productos reales de la tienda. */
export function generateDemoSales(products: { id: string; name: string; priceDop: number }[], days = 60, now = new Date()): Sale[] {
  if (products.length === 0) return [];
  const rnd = mulberry32(2026);
  // Los primeros productos de la lista se venden más (distribución tipo "top ventas").
  const pick = () => products[Math.min(products.length - 1, Math.floor(Math.pow(rnd(), 2.2) * products.length))]!;
  const out: Sale[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const n = Math.floor(rnd() * 4) + (d < 14 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const date = new Date(now); date.setDate(date.getDate() - d); date.setHours(9 + Math.floor(rnd() * 11), Math.floor(rnd() * 60), 0, 0);
      const lines = 1 + (rnd() < 0.25 ? 1 : 0);
      const items: SaleItem[] = [];
      for (let l = 0; l < lines; l++) { const p = pick(); if (!items.some(i => i.id === p.id)) items.push({ id: p.id, name: p.name, qty: rnd() < 0.15 ? 2 : 1, unitDop: p.priceDop }); }
      const delivery = rnd() < 0.3 ? "tienda" : "domicilio";
      const status: SaleStatus = d > 6 ? (rnd() < 0.05 ? "cancelado" : "entregado") : (["pendiente", "preparando", "enviado", "entregado"] as const)[Math.floor(rnd() * 4)]!;
      out.push({
        code: `AX-DEMO${String(d).padStart(2, "0")}${k}`, createdAt: date.toISOString(), customer: NAMES[Math.floor(rnd() * NAMES.length)]!, correo: null, items,
        totalDop: items.reduce((n2, i) => n2 + i.qty * i.unitDop, 0), payment: rnd() < 0.6 ? "tarjeta" : "contra-entrega", delivery,
        provincia: delivery === "tienda" ? "" : PROVINCES[Math.floor(rnd() * PROVINCES.length)]!, status,
      });
    }
  }
  return out.reverse();
}
