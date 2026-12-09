import { useMemo, useState } from "react";
import { EyeOff, Pencil, Percent, Plus, Search, Tag } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { applyDiscount, removeOffers } from "@/lib/admin-actions";
import { CATEGORY_LABEL, type CategoryKey } from "@/lib/admin-store";
import { offerPercent, type AdminRow } from "@/lib/admin-registry";
import { formatDop } from "@/lib/currency";
import { ProductForm } from "./product-form";

const PAGE = 30;

export function Products({ rows }: { rows: AdminRow[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CategoryKey | "all">("all");
  const [status, setStatus] = useState<"all" | "offer" | "hidden" | "custom" | "low">("all");
  const [limit, setLimit] = useState(PAGE);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [percent, setPercent] = useState("15");
  const [editing, setEditing] = useState<AdminRow | null>(null);
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => rows.filter(r => {
    if (cat !== "all" && r.category !== cat) return false;
    if (q && !r.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (status === "offer") return offerPercent(r) > 0;
    if (status === "hidden") return r.hidden;
    if (status === "custom") return r.custom;
    if (status === "low") return r.stock !== null && r.stock <= 3;
    return true;
  }), [rows, q, cat, status]);
  const visible = filtered.slice(0, limit);
  const selected = rows.filter(r => sel.has(r.id));
  const toggle = (id: string) => setSel(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allChecked = visible.length > 0 && visible.every(r => sel.has(r.id));

  function discount() {
    const pc = Number(percent);
    if (!Number.isFinite(pc) || pc <= 0 || pc >= 90) { toast.error("Escribe un descuento entre 1 y 89 %"); return; }
    const n = applyDiscount(selected, pc);
    toast.success(`Oferta de ${pc}% aplicada a ${n} producto${n === 1 ? "" : "s"}`);
    setSel(new Set());
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar producto" className="pl-9" value={q} onChange={e => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Buscar producto…" /></div>
        <select aria-label="Categoría" className="h-10 rounded-md border border-input bg-background px-3 text-base" value={cat} onChange={e => { setCat(e.target.value as CategoryKey | "all"); setLimit(PAGE); }}>
          <option value="all">Todas las categorías</option>
          {(Object.keys(CATEGORY_LABEL) as CategoryKey[]).map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
        <select aria-label="Estado" className="h-10 rounded-md border border-input bg-background px-3 text-base" value={status} onChange={e => { setStatus(e.target.value as typeof status); setLimit(PAGE); }}>
          <option value="all">Todos</option><option value="offer">En oferta</option><option value="hidden">Ocultos</option><option value="custom">Agregados por mí</option><option value="low">Stock bajo</option>
        </select>
        <Button onClick={() => setCreating(true)}><Plus /> Agregar celular / producto</Button>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-base">
          <strong>{selected.length} seleccionado{selected.length === 1 ? "" : "s"}</strong>
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <Percent className="size-4" /><Input aria-label="Porcentaje de descuento" className="h-9 w-20" inputMode="numeric" value={percent} onChange={e => setPercent(e.target.value)} />
            <Button size="sm" onClick={discount}><Tag /> Poner en oferta</Button>
            <Button size="sm" variant="outline" onClick={() => { const n = removeOffers(selected); toast.success(`Ofertas quitadas: ${n}`); setSel(new Set()); }}>Quitar oferta</Button>
            <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>Cancelar</Button>
          </span>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-base">
          <thead className="bg-muted/50 text-left text-sm uppercase text-muted-foreground"><tr>
            <th className="w-10 p-3"><Checkbox aria-label="Seleccionar todos" checked={allChecked} onCheckedChange={v => setSel(v ? new Set([...sel, ...visible.map(r => r.id)]) : new Set([...sel].filter(id => !visible.some(r => r.id === id))))} /></th>
            <th className="p-3">Producto</th><th className="p-3">Categoría</th><th className="p-3 text-right">Precio</th><th className="p-3 text-right">Stock</th><th className="p-3">Estado</th><th className="w-12 p-3" />
          </tr></thead>
          <tbody>
            {visible.map(r => {
              const pc = offerPercent(r);
              return (
                <tr key={`${r.category}-${r.id}`} className={`border-t border-border ${r.hidden ? "opacity-55" : ""}`}>
                  <td className="p-3"><Checkbox aria-label={`Seleccionar ${r.name}`} checked={sel.has(r.id)} onCheckedChange={() => toggle(r.id)} /></td>
                  <td className="p-3"><div className="flex items-center gap-3"><div className="size-10 shrink-0 overflow-hidden rounded bg-muted">{r.image && <img src={r.image} alt="" loading="lazy" className="size-full object-contain" />}</div><span className="font-medium">{r.name}</span></div></td>
                  <td className="p-3 text-muted-foreground">{CATEGORY_LABEL[r.category]}</td>
                  <td className="p-3 text-right">{r.priceDop === null ? <span className="text-muted-foreground">Por confirmar</span> : <>{formatDop(r.priceDop)}{pc > 0 && <span className="block text-sm text-muted-foreground line-through">{formatDop(r.oldPriceDop!)}</span>}</>}</td>
                  <td className="p-3 text-right">{r.stock ?? "—"}</td>
                  <td className="p-3"><div className="flex flex-wrap gap-1">
                    {pc > 0 && <Badge className="bg-emerald-600 hover:bg-emerald-600">-{pc}%</Badge>}
                    {r.hidden && <Badge variant="secondary"><EyeOff className="mr-1 size-3" />Oculto</Badge>}
                    {r.custom && <Badge variant="outline">Nuevo</Badge>}
                    {r.edited && !r.custom && <Badge variant="outline">Editado</Badge>}
                  </div></td>
                  <td className="p-3"><Button size="icon" variant="ghost" aria-label={`Editar ${r.name}`} onClick={() => setEditing(r)}><Pencil /></Button></td>
                </tr>
              );
            })}
            {visible.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No hay productos con esos filtros</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-base text-muted-foreground">
        <span>Mostrando {visible.length} de {filtered.length}</span>
        {visible.length < filtered.length && <Button variant="outline" size="sm" onClick={() => setLimit(l => l + PAGE)}>Mostrar más</Button>}
      </div>

      {creating && <ProductForm key="new" row={null} open onClose={() => setCreating(false)} />}
      {editing && <ProductForm key={editing.id} row={editing} open onClose={() => setEditing(null)} />}
    </div>
  );
}
