import type { Sale } from "@/lib/sales";

/* Cálculos del panel (funciones puras para poder probarlas). Las ventas canceladas no cuentan. */

export const countable = (s: Sale) => s.status !== "cancelado";
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

/** Ventas de los últimos `days` días (hoy incluido). `offset` desplaza la ventana hacia atrás (período anterior). */
export function inRange(sales: Sale[], days: number, now = new Date(), offset = 0) {
  const end = startOfDay(now); end.setDate(end.getDate() + 1 - offset * days);
  const start = new Date(end); start.setDate(start.getDate() - days);
  return sales.filter(s => { const t = new Date(s.createdAt); return t >= start && t < end && countable(s); });
}

export function kpis(sales: Sale[]) {
  const revenue = sales.reduce((n, s) => n + s.totalDop, 0);
  const units = sales.reduce((n, s) => n + s.items.reduce((m, i) => m + i.qty, 0), 0);
  return { revenue, orders: sales.length, units, avg: sales.length ? Math.round(revenue / sales.length) : 0 };
}

export function pctChange(now: number, before: number) { return before === 0 ? (now > 0 ? 100 : 0) : Math.round(((now - before) / before) * 100); }

export function dailySeries(sales: Sale[], days: number, now = new Date()) {
  const out: { key: string; label: string; revenue: number; orders: number }[] = [];
  const idx = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = startOfDay(now); d.setDate(d.getDate() - i);
    idx.set(dayKey(d), out.length);
    out.push({ key: dayKey(d), label: `${d.getDate()}/${d.getMonth() + 1}`, revenue: 0, orders: 0 });
  }
  for (const s of sales) { const i = idx.get(dayKey(new Date(s.createdAt))); if (i !== undefined) { out[i]!.revenue += s.totalDop; out[i]!.orders += 1; } }
  return out;
}

export function topProducts(sales: Sale[], limit = 8) {
  const m = new Map<string, { id: string; name: string; units: number; revenue: number }>();
  for (const s of sales) for (const i of s.items) {
    const cur = m.get(i.id) ?? { id: i.id, name: i.name, units: 0, revenue: 0 };
    cur.units += i.qty; cur.revenue += i.qty * i.unitDop; m.set(i.id, cur);
  }
  return [...m.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, limit);
}

export function groupBy(sales: Sale[], key: (i: Sale["items"][number], s: Sale) => string) {
  const m = new Map<string, number>();
  for (const s of sales) for (const i of s.items) { const k = key(i, s); m.set(k, (m.get(k) ?? 0) + i.qty * i.unitDop); }
  return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function bySale(sales: Sale[], key: (s: Sale) => string) {
  const m = new Map<string, number>();
  for (const s of sales) m.set(key(s), (m.get(key(s)) ?? 0) + s.totalDop);
  return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
/** Pedidos e ingresos por día de la semana (domingo = 0). */
export function byWeekday(sales: Sale[]) {
  const out = WEEKDAYS.map(name => ({ name, orders: 0, revenue: 0 }));
  for (const s of sales) { const d = out[new Date(s.createdAt).getDay()]!; d.orders += 1; d.revenue += s.totalDop; }
  return out;
}
/** Cantidad de pedidos por estado (incluye cancelados). */
export function byStatus(sales: Sale[]) {
  const m = new Map<string, number>();
  for (const s of sales) m.set(s.status, (m.get(s.status) ?? 0) + 1);
  return [...m.entries()].map(([status, count]) => ({ status, count }));
}
/** Clientes que más han comprado. */
export function topCustomers(sales: Sale[], limit = 5) {
  const m = new Map<string, { name: string; orders: number; total: number }>();
  for (const s of sales) {
    const k = s.correo ?? s.customer;
    const cur = m.get(k) ?? { name: s.customer, orders: 0, total: 0 };
    cur.orders += 1; cur.total += s.totalDop; m.set(k, cur);
  }
  return [...m.values()].sort((a, b) => b.total - a.total).slice(0, limit);
}
