import { useState } from "react";
import { Flame, Search, Tag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { removeOffers, saveRowPricing } from "@/lib/admin-actions";
import { CATEGORY_LABEL } from "@/lib/admin-store";
import { offerPercent, type AdminRow } from "@/lib/admin-registry";
import { formatDop } from "@/lib/currency";

const round10 = (n: number) => Math.max(10, Math.round(n / 10) * 10);
const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(/[^\d.]/g, "")));
const basePrice = (r: AdminRow) => (r.priceDop !== null && r.oldPriceDop !== null && r.oldPriceDop > r.priceDop ? r.oldPriceDop : r.priceDop);

/** Poner una oferta a UN producto: sale en el inicio (Ofertas) y en la página de su categoría. */
export function Offers({ rows }: { rows: AdminRow[] }) {
  const [q, setQ] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [percent, setPercent] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const active = rows.filter(r => offerPercent(r) > 0 && !r.hidden);
  const picked = rows.find(r => r.id === pickedId) ?? null;
  const base = picked ? basePrice(picked) : null;
  const results = q.trim().length < 2 ? [] : rows.filter(r => !r.hidden && r.priceDop !== null && r.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8);

  function pick(r: AdminRow) {
    setPickedId(r.id); setQ("");
    const pc = offerPercent(r);
    setPercent(pc > 0 ? String(pc) : ""); setOfferPrice(pc > 0 ? String(r.priceDop) : "");
  }
  function onPercent(v: string) {
    setPercent(v);
    const pc = num(v);
    if (base !== null && Number.isFinite(pc) && pc > 0 && pc < 90) setOfferPrice(String(round10(base * (1 - pc / 100)))); else setOfferPrice("");
  }
  function onPrice(v: string) {
    setOfferPrice(v);
    const p = num(v);
    if (base !== null && Number.isFinite(p) && p > 0 && p < base) setPercent(String(Math.round((1 - p / base) * 100))); else setPercent("");
  }
  function publish() {
    const p = num(offerPrice);
    if (!picked || base === null) return;
    if (!Number.isFinite(p) || p <= 0 || p >= base) { toast.error(`El precio de oferta debe ser menor que ${formatDop(base)}`); return; }
    saveRowPricing(picked, { priceDop: Math.round(p), oldPriceDop: base, stock: picked.stock, hidden: picked.hidden });
    toast.success(`Oferta publicada: ${picked.name}`);
    setPickedId(null); setPercent(""); setOfferPrice("");
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5">
        <h3 className="mb-1 text-base font-semibold">Poner oferta a un producto</h3>
        <p className="mb-4 text-base text-muted-foreground">Busca el producto y elige su descuento. La oferta aparece en la zona principal (Ofertas del inicio) y en la página de su categoría.</p>
        {!picked ? (
          <div>
            <div className="relative max-w-xl"><Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar producto para la oferta" className="h-12 pl-10 text-base" value={q} onChange={e => setQ(e.target.value)} placeholder="Escribe el nombre del producto…" /></div>
            {results.length > 0 && (
              <ul className="mt-3 max-w-xl divide-y divide-border rounded-lg border border-border">
                {results.map(r => (
                  <li key={`${r.category}-${r.id}`}><button type="button" onClick={() => pick(r)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted/50">
                    <span className="size-11 shrink-0 overflow-hidden rounded bg-muted">{r.image && <img src={r.image} alt="" className="size-full object-contain" />}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-base font-medium">{r.name}</span><span className="text-sm text-muted-foreground">{CATEGORY_LABEL[r.category]}</span></span>
                    <span className="text-base font-semibold">{formatDop(r.priceDop!)}</span>
                  </button></li>
                ))}
              </ul>
            )}
            {q.trim().length >= 2 && results.length === 0 && <p className="mt-3 text-base text-muted-foreground">No se encontró ningún producto con ese nombre.</p>}
          </div>
        ) : (
          <div className="max-w-xl space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-border p-3">
              <span className="size-14 shrink-0 overflow-hidden rounded bg-muted">{picked.image && <img src={picked.image} alt="" className="size-full object-contain" />}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold">{picked.name}</span><span className="text-base text-muted-foreground">{CATEGORY_LABEL[picked.category]} · Precio normal {base === null ? "—" : formatDop(base)}</span></span>
              <Button variant="ghost" onClick={() => setPickedId(null)}>Cambiar</Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label htmlFor="of-pc" className="text-base">Descuento (%)</Label><Input id="of-pc" inputMode="numeric" className="mt-2 h-12 text-base" value={percent} onChange={e => onPercent(e.target.value)} placeholder="Ej. 15" /></div>
              <div><Label htmlFor="of-price" className="text-base">Precio en oferta (RD$)</Label><Input id="of-price" inputMode="numeric" className="mt-2 h-12 text-base" value={offerPrice} onChange={e => onPrice(e.target.value)} placeholder="Ej. 29900" /></div>
            </div>
            {base !== null && Number.isFinite(num(offerPrice)) && num(offerPrice) < base && <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-base text-emerald-500"><Flame className="mr-1 inline size-4" />Se mostrará <s>{formatDop(base)}</s> → <strong>{formatDop(num(offerPrice))}</strong> (-{percent || "?"}%)</p>}
            <div className="flex gap-2"><Button size="lg" onClick={publish}><Tag /> Publicar oferta</Button><Button size="lg" variant="ghost" onClick={() => setPickedId(null)}>Cancelar</Button></div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h3 className="mb-3 text-base font-semibold">Ofertas activas ({active.length})</h3>
        {active.length === 0 ? <p className="text-base text-muted-foreground">No hay ofertas activas.</p> : (
          <ul className="divide-y divide-border">
            {active.map(r => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 text-base">
                <div className="size-12 shrink-0 overflow-hidden rounded bg-muted">{r.image && <img src={r.image} alt="" loading="lazy" className="size-full object-contain" />}</div>
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{r.name}</p><p className="text-sm text-muted-foreground">{CATEGORY_LABEL[r.category]}</p></div>
                <div className="text-right"><p className="font-semibold">{formatDop(r.priceDop!)}</p><p className="text-sm text-muted-foreground line-through">{formatDop(r.oldPriceDop!)}</p></div>
                <span className="w-16 rounded bg-emerald-600 px-2 py-1 text-center text-sm font-bold text-white">-{offerPercent(r)}%</span>
                <Button variant="outline" onClick={() => pick(r)}>Editar</Button>
                <Button variant="ghost" onClick={() => { removeOffers([r]); toast.success("Oferta quitada"); }}>Quitar</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
