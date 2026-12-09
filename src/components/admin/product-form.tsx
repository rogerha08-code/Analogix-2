import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { fileToDataUrl, saveRowPricing } from "@/lib/admin-actions";
import { ADDABLE_CATEGORIES, CATEGORY_LABEL, deleteCustom, getAdminData, removeOverride, saveCustom, type CategoryKey, type CustomProduct } from "@/lib/admin-store";
import { offerPercent, type AdminRow } from "@/lib/admin-registry";
import { formatDop } from "@/lib/currency";
import { storageLabel, variantDop } from "@/lib/storage-pricing";

const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(/[^\d.]/g, "")));
const list = (v: string) => v.split(",").map(x => x.trim()).filter(Boolean);

/** Crear un producto nuevo (row = null) o editar el precio/oferta/stock de uno existente. */
export function ProductForm({ row, open, onClose }: { row: AdminRow | null; open: boolean; onClose: () => void }) {
  const isNew = row === null;
  const custom = !isNew && row.custom ? getAdminData().custom.find(c => c.id === row.id) : undefined;
  const editable = isNew || !!custom; // nombre, foto y detalles solo en productos creados por el admin
  const [name, setName] = useState(row?.name ?? "");
  const [category, setCategory] = useState<CategoryKey>(row?.category && ADDABLE_CATEGORIES.includes(row.category) ? row.category : "android");
  const [image, setImage] = useState<string>(row?.image ?? "");
  const [price, setPrice] = useState(row?.priceDop != null ? String(row.priceDop) : "");
  const [oldPrice, setOldPrice] = useState(row?.oldPriceDop != null ? String(row.oldPriceDop) : "");
  const [stock, setStock] = useState(row?.stock != null ? String(row.stock) : "");
  const [hidden, setHidden] = useState(row?.hidden ?? false);
  const [colors, setColors] = useState(custom?.colors.join(", ") ?? "");
  const [storage, setStorage] = useState(custom?.storage.join(", ") ?? "");
  const [description, setDescription] = useState(custom?.description ?? "");
  const [tiers, setTiers] = useState<Record<string, string>>(Object.fromEntries(Object.entries(custom?.tiers ?? row?.tiers ?? {}).map(([k, v]) => [k, String(v)])));
  const [error, setError] = useState("");

  const p = num(price), o = num(oldPrice);
  const pct = offerPercent({ priceDop: p, oldPriceDop: o });
  // Tamaños de almacenamiento: los del producto, o los que escribas si es un producto nuevo.
  const sizes = (editable ? list(storage).map(Number).filter(n => Number.isFinite(n) && n > 0) : row?.storage ?? []).sort((a, b) => a - b);
  const extraSizes = sizes.filter((n, i) => i > 0 && sizes.indexOf(n) === i);

  async function pickFile(f: File | undefined) {
    if (!f) return;
    try { setImage(await fileToDataUrl(f)); } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo cargar la imagen"); }
  }

  function submit() {
    if (editable && name.trim().length < 2) return setError("Escribe el nombre del producto");
    if (p === null || !Number.isFinite(p) || p <= 0) return isNew || custom ? setError("Escribe un precio válido en RD$") : setError("Escribe un precio válido en RD$ (o usa «Restaurar» para volver al original)");
    if (o !== null && (!Number.isFinite(o) || o <= p)) return setError("El precio anterior debe ser mayor que el precio actual para que sea una oferta");
    const st = num(stock);
    if (st !== null && (!Number.isInteger(st) || st < 0)) return setError("El stock debe ser un número entero");
    const tiersOut: Record<string, number> = {};
    for (const gb of extraSizes) {
      const t = num(tiers[String(gb)] ?? "");
      if (t === null || Number.isNaN(t)) continue;
      if (!Number.isFinite(t) || t <= 0) return setError(`Precio inválido para ${storageLabel(gb)}`);
      tiersOut[String(gb)] = Math.round(t);
    }
    let ok = true;
    if (isNew || custom) {
      const prod: CustomProduct = {
        id: custom?.id ?? `custom-${Date.now().toString(36)}`, category: custom?.category ?? category, name: name.trim(), image: image || null,
        storage: list(storage).map(Number).filter(n => Number.isFinite(n) && n > 0), colors: list(colors), description: description.trim(),
        priceDop: Math.round(p), oldPriceDop: o === null ? null : Math.round(o), stock: st, tiers: tiersOut, hidden, createdAt: custom?.createdAt ?? new Date().toISOString(),
      };
      ok = saveCustom(prod);
    } else {
      ok = saveRowPricing(row, { priceDop: Math.round(p), oldPriceDop: o === null ? null : Math.round(o), stock: st, hidden, tiers: tiersOut });
    }
    if (!ok) { toast.error("No se pudo guardar el producto. Intenta de nuevo."); return; }
    toast.success(isNew ? "Producto agregado" : "Cambios guardados");
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isNew ? "Agregar producto" : `Editar: ${row.name}`}</DialogTitle>
          <DialogDescription>Los precios se escriben en pesos dominicanos (RD$). Los cambios se ven al instante en la tienda.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {editable && (
            <>
              <div><Label htmlFor="pf-name">Nombre</Label><Input id="pf-name" className="mt-2" value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Galaxy A36" /></div>
              {isNew && <div><Label htmlFor="pf-cat">Categoría</Label>
                <select id="pf-cat" className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3 text-base" value={category} onChange={e => setCategory(e.target.value as CategoryKey)}>
                  {ADDABLE_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
                </select></div>}
              <div>
                <Label>Foto</Label>
                <div className="mt-2 flex items-center gap-3">
                  <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-muted">{image ? <img src={image} alt="" className="size-full object-contain" /> : <ImagePlus className="size-5 text-muted-foreground" />}</div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <Input type="file" accept="image/*" aria-label="Subir foto" onChange={e => void pickFile(e.target.files?.[0])} />
                    <Input aria-label="URL de la foto" value={image.startsWith("data:") ? "" : image} onChange={e => setImage(e.target.value)} placeholder="…o pega la URL de una imagen" />
                  </div>
                </div>
              </div>
            </>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div><Label htmlFor="pf-price">Precio actual (RD$)</Label><Input id="pf-price" inputMode="numeric" className="mt-2" value={price} onChange={e => { setPrice(e.target.value); setError(""); }} placeholder="35000" /></div>
            <div><Label htmlFor="pf-old">Precio anterior (oferta)</Label><Input id="pf-old" inputMode="numeric" className="mt-2" value={oldPrice} onChange={e => { setOldPrice(e.target.value); setError(""); }} placeholder="Vacío = sin oferta" /></div>
          </div>
          {pct > 0 && <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-base text-emerald-600">En oferta: -{pct}% (de {formatDop(o!)} a {formatDop(p!)}). Se mostrará en la tienda y en el inicio.</p>}
          {sizes.length > 1 && (
            <div className="space-y-2 rounded-md border border-border p-3">
              <p className="text-base font-medium">Precio según almacenamiento (RD$)</p>
              <p className="text-sm text-muted-foreground">El precio de arriba es el de {storageLabel(sizes[0]!)}. Deja vacío un tamaño para que suba automáticamente (+12% por escalón) o escribe su precio exacto.</p>
              {extraSizes.map(gb => (
                <div key={gb} className="flex items-center gap-3">
                  <Label htmlFor={`pf-tier-${gb}`} className="w-20 shrink-0">{storageLabel(gb)}</Label>
                  <Input id={`pf-tier-${gb}`} inputMode="numeric" value={tiers[String(gb)] ?? ""} onChange={e => { setTiers(t => ({ ...t, [String(gb)]: e.target.value })); setError(""); }} placeholder={p && Number.isFinite(p) ? `Automático: ${formatDop(variantDop(p, sizes, gb))}` : "Automático"} />
                </div>
              ))}
            </div>
          )}
          <div><Label htmlFor="pf-stock">Stock (unidades disponibles)</Label><Input id="pf-stock" inputMode="numeric" className="mt-2" value={stock} onChange={e => setStock(e.target.value)} placeholder="Automático si lo dejas vacío" /></div>
          {editable && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div><Label htmlFor="pf-colors">Colores</Label><Input id="pf-colors" className="mt-2" value={colors} onChange={e => setColors(e.target.value)} placeholder="Negro, Azul" /></div>
                <div><Label htmlFor="pf-storage">Almacenamiento (GB)</Label><Input id="pf-storage" className="mt-2" value={storage} onChange={e => setStorage(e.target.value)} placeholder="128, 256" /></div>
              </div>
              <div><Label htmlFor="pf-desc">Descripción</Label><Textarea id="pf-desc" className="mt-2" rows={3} value={description} onChange={e => setDescription(e.target.value)} /></div>
            </>
          )}
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
            <Label htmlFor="pf-hidden" className="cursor-pointer">Ocultar de la tienda</Label>
            <Switch id="pf-hidden" checked={hidden} onCheckedChange={setHidden} />
          </div>
          {error && <p role="alert" className="text-base text-destructive">{error}</p>}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <div>
            {!isNew && !row.custom && row.edited && <Button type="button" variant="outline" onClick={() => { removeOverride(row.id); toast.success("Producto restaurado al original"); onClose(); }}>Restaurar original</Button>}
            {custom && <Button type="button" variant="outline" className="text-destructive" onClick={() => { if (confirm("¿Eliminar este producto?")) { deleteCustom(custom.id); toast.success("Producto eliminado"); onClose(); } }}>Eliminar</Button>}
          </div>
          <div className="flex gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button><Button type="button" onClick={submit}>Guardar</Button></div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
