import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, Crown, DollarSign, Package, Receipt, ShoppingBag, Timer, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { byStatus, byWeekday, bySale, countable, dailySeries, groupBy, inRange, kpis, pctChange, topCustomers, topProducts } from "@/lib/admin-analytics";
import { CATEGORY_LABEL, type CategoryKey } from "@/lib/admin-store";
import type { AdminRow } from "@/lib/admin-registry";
import { formatDop } from "@/lib/currency";
import type { Sale } from "@/lib/sales";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];
const STATUS_COLOR: Record<string, string> = { pendiente: "#f59e0b", preparando: "#3b82f6", enviado: "#8b5cf6", entregado: "#10b981", cancelado: "#ef4444" };
const PERIODS = [7, 30, 90] as const;
const money = (v: unknown) => formatDop(Number(v));
const short = (v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v));
const TICK = { fontSize: 13, fill: "currentColor" };

/* Tooltip legible en modo claro y oscuro: fondo y texto salen de las variables del tema. */
const tooltipProps = {
  contentStyle: { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 14, boxShadow: "0 8px 24px rgb(0 0 0 / 0.35)" },
  itemStyle: { color: "var(--popover-foreground)" },
  labelStyle: { color: "var(--popover-foreground)", fontWeight: 600 },
  wrapperStyle: { zIndex: 50, outline: "none" },
  cursor: { fill: "currentColor", fillOpacity: 0.08 },
} as const;

function Card({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-border bg-card p-5 ${className}`}><h3 className="mb-4 text-base font-semibold">{title}</h3>{children}</section>;
}
function Empty() { return <p className="grid h-48 place-items-center text-base text-muted-foreground">Sin datos en este período</p>; }

export function Overview({ sales, rows, categoryOf, onDemo }: { sales: Sale[]; rows: AdminRow[]; categoryOf: (id: string) => CategoryKey | null; onDemo: () => void }) {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [metric, setMetric] = useState<"units" | "revenue">("units");
  const [allProducts, setAllProducts] = useState(false);
  const cur = useMemo(() => inRange(sales, days), [sales, days]);
  const prev = useMemo(() => inRange(sales, days, new Date(), 1), [sales, days]);
  const everything = useMemo(() => sales.filter(countable), [sales]);
  const k = kpis(cur), kp = kpis(prev), kAll = kpis(everything);
  const series = useMemo(() => dailySeries(cur, days), [cur, days]);
  const top = useMemo(() => topProducts(cur, 8).sort((a, b) => b[metric] - a[metric]), [cur, metric]);
  const table = useMemo(() => topProducts(cur, Infinity), [cur]);
  const cats = useMemo(() => groupBy(cur, i => { const c = categoryOf(i.id); return c ? CATEGORY_LABEL[c] : "Otros"; }), [cur, categoryOf]);
  const pays = useMemo(() => bySale(cur, s => (s.payment === "tarjeta" ? "Tarjeta" : s.delivery === "tienda" ? "Pago en tienda" : "Contra entrega")), [cur]);
  const provs = useMemo(() => bySale(cur.filter(s => s.delivery === "domicilio" && s.provincia), s => s.provincia).slice(0, 6), [cur]);
  const weekdays = useMemo(() => byWeekday(cur), [cur]);
  const statuses = useMemo(() => byStatus(sales), [sales]);
  const customers = useMemo(() => topCustomers(cur, 5), [cur]);
  const stockById = useMemo(() => new Map(rows.map(r => [r.id, r.stock])), [rows]);
  const lowStock = rows.filter(r => r.stock !== null && r.stock <= 3 && !r.hidden);
  const recent = sales.filter(countable).slice(0, 5);
  const star = top.length ? [...top].sort((a, b) => b.units - a.units)[0]! : null;
  const bestDay = series.reduce<(typeof series)[number] | null>((b, d) => (d.revenue > (b?.revenue ?? 0) ? d : b), null);
  const pending = sales.filter(s => s.status === "pendiente" || s.status === "preparando").length;
  const totalRevenue = table.reduce((n, p) => n + p.revenue, 0);

  const cards = [
    { label: "Ingresos", value: formatDop(k.revenue), delta: pctChange(k.revenue, kp.revenue), icon: DollarSign },
    { label: "Pedidos", value: String(k.orders), delta: pctChange(k.orders, kp.orders), icon: ShoppingBag },
    { label: "Unidades vendidas", value: String(k.units), delta: pctChange(k.units, kp.units), icon: Package },
    { label: "Ticket promedio", value: formatDop(k.avg), delta: pctChange(k.avg, kp.avg), icon: Receipt },
  ];
  const highlights = [
    { label: "Total vendido (todo el tiempo)", value: formatDop(kAll.revenue), sub: `${kAll.units} unidades · ${kAll.orders} pedidos`, icon: Trophy },
    { label: "Producto estrella", value: star ? star.name : "—", sub: star ? `${star.units} vendidos · ${formatDop(star.revenue)}` : "Sin ventas en el período", icon: Crown },
    { label: "Mejor día", value: bestDay && bestDay.revenue > 0 ? bestDay.label : "—", sub: bestDay && bestDay.revenue > 0 ? `${formatDop(bestDay.revenue)} · ${bestDay.orders} pedido${bestDay.orders === 1 ? "" : "s"}` : "Sin ventas en el período", icon: TrendingUp },
    { label: "Pedidos por atender", value: String(pending), sub: "Pendientes y en preparación", icon: Timer },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border p-1" role="group" aria-label="Período">
          {PERIODS.map(p => <button key={p} type="button" onClick={() => setDays(p)} aria-pressed={days === p} className={`rounded-md px-4 py-2 text-base ${days === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{p} días</button>)}
        </div>
        {sales.length === 0 && <Button variant="outline" size="lg" onClick={onDemo}>Cargar ventas de ejemplo</Button>}
      </div>
      {sales.length === 0 && <p className="rounded-lg border border-dashed border-border p-4 text-base text-muted-foreground">Todavía no hay ventas. Cada compra que se confirme en la tienda aparecerá aquí. Mientras tanto, puedes cargar ventas de ejemplo para ver cómo se ven los gráficos.</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(c => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between text-base text-muted-foreground">{c.label}<c.icon className="size-5" /></div>
            <p className="mt-2 text-3xl font-bold tracking-tight">{c.value}</p>
            <p className={`mt-1 flex items-center gap-1 text-sm ${c.delta >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {c.delta >= 0 ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}{c.delta >= 0 ? "+" : ""}{c.delta}% vs. período anterior
            </p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {highlights.map(c => (
          <div key={c.label} className="rounded-xl border border-border bg-secondary/30 p-5">
            <div className="flex items-center justify-between text-base text-muted-foreground">{c.label}<c.icon className="size-5 text-primary" /></div>
            <p className="mt-2 truncate text-xl font-bold" title={c.value}>{c.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c.sub}</p>
          </div>
        ))}
      </div>

      <Card title={`Ingresos por día (últimos ${days} días)`}>
        <div className="h-72 text-muted-foreground">
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={series} margin={{ left: 0, right: 8, top: 8 }}>
            <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} /><stop offset="100%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} />
            <XAxis dataKey="label" tick={TICK} interval={days > 30 ? 6 : days > 7 ? 3 : 0} />
            <YAxis tick={TICK} tickFormatter={short} width={52} />
            <Tooltip {...tooltipProps} formatter={(v: unknown, name: unknown) => [name === "orders" ? String(v) : money(v), name === "orders" ? "Pedidos" : "Ingresos"]} />
            <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2.5} fill="url(#rev)" activeDot={{ r: 5 }} />
          </AreaChart></ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Productos más vendidos">
          <div className="mb-3 inline-flex rounded-lg border border-border p-0.5 text-sm">
            {(["units", "revenue"] as const).map(m => <button key={m} type="button" onClick={() => setMetric(m)} aria-pressed={metric === m} className={`rounded-md px-3 py-1.5 ${metric === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{m === "units" ? "Unidades" : "Ingresos"}</button>)}
          </div>
          {top.length === 0 ? <Empty /> : <div className="h-80 text-muted-foreground"><ResponsiveContainer width="100%" height="100%"><BarChart data={top} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} horizontal={false} />
            <XAxis type="number" tick={TICK} tickFormatter={(v: number) => (metric === "revenue" ? short(v) : String(v))} />
            <YAxis type="category" dataKey="name" width={150} tick={TICK} />
            <Tooltip {...tooltipProps} formatter={(v: unknown) => [metric === "revenue" ? money(v) : `${v} uds.`, metric === "revenue" ? "Ingresos" : "Vendidas"]} />
            <Bar dataKey={metric} radius={[0, 4, 4, 0]}>{top.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Bar>
          </BarChart></ResponsiveContainer></div>}
        </Card>
        <Card title="Ventas por categoría">
          {cats.length === 0 ? <Empty /> : <div className="h-80"><ResponsiveContainer width="100%" height="100%"><PieChart>
            <Pie data={cats} dataKey="value" nameKey="name" innerRadius={60} outerRadius={105} paddingAngle={2} stroke="var(--card)">{cats.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie>
            <Tooltip {...tooltipProps} formatter={(v: unknown) => money(v)} /><Legend wrapperStyle={{ fontSize: 14 }} />
          </PieChart></ResponsiveContainer></div>}
        </Card>
        <Card title="Ventas por día de la semana">
          {cur.length === 0 ? <Empty /> : <div className="h-64 text-muted-foreground"><ResponsiveContainer width="100%" height="100%"><BarChart data={weekdays} margin={{ left: 0, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} vertical={false} />
            <XAxis dataKey="name" tick={TICK} /><YAxis tick={TICK} allowDecimals={false} width={36} />
            <Tooltip {...tooltipProps} formatter={(v: unknown, name: unknown) => [name === "orders" ? `${v} pedidos` : money(v), name === "orders" ? "Pedidos" : "Ingresos"]} />
            <Bar dataKey="orders" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div>}
        </Card>
        <Card title="Estado de los pedidos">
          {statuses.length === 0 ? <Empty /> : <div className="h-64 text-muted-foreground"><ResponsiveContainer width="100%" height="100%"><BarChart data={statuses} margin={{ left: 0, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} vertical={false} />
            <XAxis dataKey="status" tick={TICK} /><YAxis tick={TICK} allowDecimals={false} width={36} />
            <Tooltip {...tooltipProps} formatter={(v: unknown) => [`${v} pedidos`, "Cantidad"]} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>{statuses.map(s => <Cell key={s.status} fill={STATUS_COLOR[s.status] ?? "#3b82f6"} />)}</Bar>
          </BarChart></ResponsiveContainer></div>}
        </Card>
        <Card title="Método de pago">
          {pays.length === 0 ? <Empty /> : <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart>
            <Pie data={pays} dataKey="value" nameKey="name" outerRadius={85} stroke="var(--card)">{pays.map((_, i) => <Cell key={i} fill={COLORS[(i + 3) % COLORS.length]} />)}</Pie>
            <Tooltip {...tooltipProps} formatter={(v: unknown) => money(v)} /><Legend wrapperStyle={{ fontSize: 14 }} />
          </PieChart></ResponsiveContainer></div>}
        </Card>
        <Card title="Provincias con más envíos">
          {provs.length === 0 ? <Empty /> : <div className="h-64 text-muted-foreground"><ResponsiveContainer width="100%" height="100%"><BarChart data={provs} layout="vertical" margin={{ left: 8, right: 16 }}>
            <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={150} tick={TICK} />
            <Tooltip {...tooltipProps} formatter={(v: unknown) => money(v)} /><Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
          </BarChart></ResponsiveContainer></div>}
        </Card>
      </div>

      <Card title="Cuánto se vendió de cada producto">
        {table.length === 0 ? <Empty /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-base">
                <thead className="text-left text-sm uppercase text-muted-foreground"><tr><th className="pb-2">Producto</th><th className="pb-2 text-right">Vendidas</th><th className="pb-2 text-right">Ingresos</th><th className="pb-2 text-right">% del total</th><th className="pb-2 text-right">Stock</th></tr></thead>
                <tbody>
                  {(allProducts ? table : table.slice(0, 8)).map((p, i) => {
                    const stock = stockById.get(p.id);
                    return (
                      <tr key={p.id} className="border-t border-border">
                        <td className="py-2.5 pr-3"><span className="mr-2 inline-block w-5 text-muted-foreground">{i + 1}</span><span className="font-medium">{p.name}</span></td>
                        <td className="py-2.5 text-right font-semibold">{p.units}</td>
                        <td className="py-2.5 text-right">{formatDop(p.revenue)}</td>
                        <td className="py-2.5 text-right text-muted-foreground">{totalRevenue ? Math.round((p.revenue / totalRevenue) * 100) : 0}%</td>
                        <td className={`py-2.5 text-right ${typeof stock === "number" && stock <= 3 ? "font-semibold text-red-500" : "text-muted-foreground"}`}>{typeof stock === "number" ? stock : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {table.length > 8 && <Button variant="outline" className="mt-3" onClick={() => setAllProducts(v => !v)}>{allProducts ? "Ver menos" : `Ver los ${table.length} productos`}</Button>}
          </>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Mejores clientes">
          {customers.length === 0 ? <p className="text-base text-muted-foreground">Aún no hay compras.</p> : <ul className="space-y-2.5">{customers.map((c, i) => <li key={c.name + i} className="flex items-center justify-between gap-3 text-base"><span className="truncate"><span className="mr-2 text-muted-foreground">{i + 1}</span>{c.name}<span className="ml-2 text-sm text-muted-foreground">{c.orders} pedido{c.orders === 1 ? "" : "s"}</span></span><strong className="shrink-0">{formatDop(c.total)}</strong></li>)}</ul>}
        </Card>
        <Card title="Alertas de stock bajo">
          {lowStock.length === 0 ? <p className="text-base text-muted-foreground">Sin alertas. Define el stock de un producto en la pestaña Productos y te avisaremos cuando queden 3 o menos.</p> : <ul className="space-y-2.5">{lowStock.map(r => <li key={r.id} className="flex items-center justify-between gap-3 text-base"><span className="flex items-center gap-2"><AlertTriangle className={`size-5 ${r.stock === 0 ? "text-red-500" : "text-amber-500"}`} />{r.name}</span><strong>{r.stock === 0 ? "Agotado" : `${r.stock} uds.`}</strong></li>)}</ul>}
        </Card>
        <Card title="Últimos pedidos">
          {recent.length === 0 ? <p className="text-base text-muted-foreground">Aún no hay pedidos.</p> : <ul className="space-y-2.5">{recent.map(s => <li key={s.code} className="flex items-center justify-between gap-3 text-base"><span className="truncate"><strong>{s.code}</strong> · {s.customer}</span><span className="shrink-0">{formatDop(s.totalDop)}</span></li>)}</ul>}
        </Card>
      </div>
    </div>
  );
}
