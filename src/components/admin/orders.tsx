import { useState } from "react";
import { Download, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadFile } from "@/lib/admin-actions";
import { formatDop } from "@/lib/currency";
import { SALE_STATUSES, salesToCSV, setSaleStatus, type Sale, type SaleStatus } from "@/lib/sales";

const COLOR: Record<SaleStatus, string> = { pendiente: "bg-amber-500", preparando: "bg-blue-500", enviado: "bg-violet-500", entregado: "bg-emerald-600", cancelado: "bg-red-500" };

export function Orders({ sales }: { sales: Sale[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<SaleStatus | "all">("all");
  const list = sales.filter(s => (status === "all" || s.status === status) && (!q || `${s.code} ${s.customer} ${s.items.map(i => i.name).join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar pedido" className="pl-9" value={q} onChange={e => setQ(e.target.value)} placeholder="Código, cliente o producto…" /></div>
        <select aria-label="Estado del pedido" className="h-10 rounded-md border border-input bg-background px-3 text-base" value={status} onChange={e => setStatus(e.target.value as SaleStatus | "all")}>
          <option value="all">Todos los estados</option>{SALE_STATUSES.map(s => <option key={s} value={s}>{s[0]!.toUpperCase() + s.slice(1)}</option>)}
        </select>
        <Button variant="outline" disabled={list.length === 0} onClick={() => downloadFile(`pedidos-${new Date().toISOString().slice(0, 10)}.csv`, "\ufeff" + salesToCSV(list), "text/csv;charset=utf-8")}><Download /> Exportar CSV</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-base">
          <thead className="bg-muted/50 text-left text-sm uppercase text-muted-foreground"><tr><th className="p-3">Pedido</th><th className="p-3">Cliente</th><th className="p-3">Productos</th><th className="p-3 text-right">Total</th><th className="p-3">Entrega / pago</th><th className="p-3">Estado</th></tr></thead>
          <tbody>
            {list.slice(0, 100).map(s => (
              <tr key={s.code} className="border-t border-border align-top">
                <td className="p-3"><p className="font-medium">{s.code}</p><p className="text-sm text-muted-foreground">{new Date(s.createdAt).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}</p>{s.demo && <Badge variant="outline" className="mt-1">Ejemplo</Badge>}</td>
                <td className="p-3"><p>{s.customer}</p><p className="text-sm text-muted-foreground">{s.correo ?? "Invitado"}</p></td>
                <td className="p-3">{s.items.map(i => <p key={i.id}>{i.qty}× {i.name}</p>)}</td>
                <td className="p-3 text-right font-medium">{formatDop(s.totalDop)}</td>
                <td className="p-3 text-sm text-muted-foreground"><p>{s.delivery === "tienda" ? "Recogida en tienda" : `Domicilio · ${s.provincia}`}</p><p>{s.payment === "tarjeta" ? "Tarjeta" : s.delivery === "tienda" ? "Pago en tienda" : "Contra entrega"}</p></td>
                <td className="p-3"><span className="flex items-center gap-2"><span className={`size-2 rounded-full ${COLOR[s.status]}`} />
                  <select aria-label={`Estado de ${s.code}`} className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={s.status} onChange={e => setSaleStatus(s.code, e.target.value as SaleStatus)}>{SALE_STATUSES.map(x => <option key={x} value={x}>{x[0]!.toUpperCase() + x.slice(1)}</option>)}</select></span></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No hay pedidos</td></tr>}
          </tbody>
        </table>
      </div>
      {list.length > 100 && <p className="text-sm text-muted-foreground">Mostrando los 100 más recientes. Usa «Exportar CSV» para ver todos.</p>}
    </div>
  );
}
