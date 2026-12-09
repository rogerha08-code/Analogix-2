import { androidPhones } from "@/lib/android-catalog";
import { products } from "@/lib/catalog";
import { gameConsoles } from "@/lib/console-catalog";
import { headphones } from "@/lib/headphone-catalog";
import { homeOffers } from "@/lib/home-offers";
import { iphones } from "@/lib/iphone-catalog";
import { samsungPhones } from "@/lib/samsung-catalog";
import { tablets } from "@/lib/tablet-catalog";
import { smartWatches } from "@/lib/watch-catalog";
import { xiaomiPhones } from "@/lib/xiaomi-catalog";
import { CATEGORY_LABEL, stockOf, type AdminData, type CategoryKey, type Snapshot } from "@/lib/admin-store";
import { toDop } from "@/lib/currency";
import { homeStorage } from "@/lib/home-storage";

type Raw = { id: string; name: string; image: string | null; price: number | null; oldPrice: number | null; colors?: string[]; description?: string | null; brand?: string; storage?: number[] };

const SOURCES: { category: CategoryKey; items: Raw[] }[] = [
  { category: "iphones", items: iphones as Raw[] },
  { category: "samsung", items: samsungPhones as Raw[] },
  { category: "android", items: androidPhones as Raw[] },
  { category: "xiaomi", items: xiaomiPhones as Raw[] },
  { category: "tablets", items: tablets as Raw[] },
  { category: "relojes", items: smartWatches as Raw[] },
  { category: "consolas", items: gameConsoles as Raw[] },
  { category: "audifonos", items: headphones as Raw[] },
  { category: "inicio", items: [...products, ...homeOffers] as Raw[] },
];

/** Una fila del administrador: producto base (de los catálogos) o producto nuevo, con los cambios ya aplicados. */
export type AdminRow = {
  id: string; category: CategoryKey; name: string; image: string | null;
  priceDop: number | null; oldPriceDop: number | null; basePriceDop: number | null;
  stock: number | null; hidden: boolean; custom: boolean; edited: boolean; snap: Snapshot;
  /** Tamaños de almacenamiento y precios exactos (RD$) que puso el admin. */
  storage: number[]; tiers: Record<string, number>;
};

export const offerPercent = (r: { priceDop: number | null; oldPriceDop: number | null }) =>
  r.priceDop !== null && r.oldPriceDop !== null && r.oldPriceDop > r.priceDop ? Math.round((1 - r.priceDop / r.oldPriceDop) * 100) : 0;

export function buildRows(d: AdminData): AdminRow[] {
  const rows: AdminRow[] = [];
  for (const src of SOURCES) {
    for (const it of src.items) {
      const o = d.overrides[it.id];
      const base = it.price === null ? null : toDop(it.price);
      const storage = it.storage ?? (src.category === "inicio" ? homeStorage(it.name) : []);
      const snap: Snapshot = { name: it.name, image: it.image, brand: it.brand ?? CATEGORY_LABEL[src.category].toUpperCase(), colors: it.colors ?? [], description: it.description ?? "", storage };
      rows.push({
        id: it.id, category: src.category, name: it.name, image: it.image, basePriceDop: base,
        priceDop: o?.priceDop !== undefined ? o.priceDop : base,
        oldPriceDop: o?.oldPriceDop !== undefined ? o.oldPriceDop : it.oldPrice === null ? null : toDop(it.oldPrice),
        stock: stockOf(it.id, d), hidden: !!o?.hidden, custom: false, edited: !!o, snap, storage, tiers: o?.tiers ?? {},
      });
    }
  }
  for (const c of d.custom) {
    rows.push({
      id: c.id, category: c.category, name: c.name, image: c.image, basePriceDop: c.priceDop, priceDop: c.priceDop, oldPriceDop: c.oldPriceDop,
      stock: stockOf(c.id, d), hidden: !!c.hidden, custom: true, edited: false, storage: c.storage, tiers: c.tiers ?? {},
      snap: { name: c.name, image: c.image, brand: CATEGORY_LABEL[c.category].toUpperCase(), colors: c.colors, description: c.description, storage: c.storage },
    });
  }
  return rows;
}

/** Busca la categoría de un producto por su id (para los gráficos). */
export function categoryLookup(d: AdminData) {
  const map = new Map<string, CategoryKey>();
  for (const src of SOURCES) for (const it of src.items) map.set(it.id, src.category);
  for (const c of d.custom) map.set(c.id, c.category);
  return (id: string): CategoryKey | null => map.get(id) ?? map.get(id.replace(/^admin-/, "")) ?? null;
}
