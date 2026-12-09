import { saveOverride, saveCustom, getAdminData } from "@/lib/admin-store";
import type { AdminRow } from "@/lib/admin-registry";

const round10 = (n: number) => Math.max(10, Math.round(n / 10) * 10);

/** Guarda precio / precio anterior / stock / visibilidad de una fila (producto base o nuevo). */
export function saveRowPricing(row: AdminRow, v: { priceDop: number | null; oldPriceDop: number | null; stock: number | null; hidden: boolean; tiers?: Record<string, number> }) {
  if (row.custom) {
    const c = getAdminData().custom.find(x => x.id === row.id);
    if (!c || v.priceDop === null) return false;
    return saveCustom({ ...c, priceDop: v.priceDop, oldPriceDop: v.oldPriceDop, stock: v.stock, hidden: v.hidden, tiers: v.tiers ?? c.tiers ?? {} });
  }
  return saveOverride(row.id, { priceDop: v.priceDop, oldPriceDop: v.oldPriceDop, stock: v.stock, hidden: v.hidden, tiers: v.tiers ?? row.tiers, snap: row.snap });
}

/** Aplica un % de descuento: el precio actual (o el anterior, si ya estaba en oferta) pasa a ser el "antes". */
export function applyDiscount(rows: AdminRow[], percent: number) {
  let n = 0;
  for (const r of rows) {
    if (r.priceDop === null) continue;
    const base = r.oldPriceDop !== null && r.oldPriceDop > r.priceDop ? r.oldPriceDop : r.priceDop;
    saveRowPricing(r, { priceDop: round10(base * (1 - percent / 100)), oldPriceDop: base, stock: r.stock, hidden: r.hidden });
    n++;
  }
  return n;
}

/** Quita la oferta: vuelve al precio anterior si lo había, o conserva el actual. */
export function removeOffers(rows: AdminRow[]) {
  let n = 0;
  for (const r of rows) {
    if (r.priceDop === null || r.oldPriceDop === null || r.oldPriceDop <= r.priceDop) continue;
    saveRowPricing(r, { priceDop: r.oldPriceDop, oldPriceDop: null, stock: r.stock, hidden: r.hidden });
    n++;
  }
  return n;
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

/** Reduce la foto a máx. 640 px para que cargue rápido y ocupe poco en la base de datos. */
export function fileToDataUrl(file: File, max = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("No se pudo leer la imagen"));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("La imagen no es válida"));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.85));
      };
      img.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}
