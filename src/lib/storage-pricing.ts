import { fromDop, toDop } from "@/lib/currency";

/*
 * PRECIO POR ALMACENAMIENTO
 * -------------------------
 * El "precio" de un producto es el de su versión más pequeña (p. ej. 128 GB).
 * Cada tamaño mayor sube un % por escalón (por defecto +12 %), redondeado a 10 pesos.
 * El administrador puede fijar el precio exacto de cualquier tamaño (`storagePrices`, en RD$) desde /admin.
 * La oferta (precio anterior) se escala en la misma proporción.
 */
export const STORAGE_STEP = 0.12;
const round10 = (n: number) => Math.round(n / 10) * 10;

export const storageLabel = (gb: number | string) => (Number(gb) >= 1024 ? `${Number(gb) / 1024} TB` : `${gb} GB`);

type Priced = { price: number | null; oldPrice: number | null; storage?: number[] | undefined; storagePrices?: Record<string, number> | undefined };

/** Precio en RD$ de un tamaño, a partir del precio base en RD$ (el del tamaño menor). */
export function variantDop(baseDop: number, storages: number[], gb: number, tiers?: Record<string, number>): number {
  const sorted = [...storages].sort((a, b) => a - b);
  const i = sorted.indexOf(gb);
  if (i <= 0) return baseDop;
  const custom = tiers?.[String(gb)];
  return custom && custom > 0 ? custom : round10(baseDop * (1 + STORAGE_STEP * i));
}

/** Precio (y precio anterior) de un producto para el almacenamiento elegido, en la base del catálogo (USD). */
export function storagePrice(item: Priced, storage: string | number | null | undefined): { price: number | null; oldPrice: number | null } {
  const gb = Number(storage);
  const list = item.storage ?? [];
  if (item.price === null || !gb || list.length < 2 || !list.includes(gb)) return { price: item.price, oldPrice: item.oldPrice };
  const baseDop = toDop(item.price);
  const dop = variantDop(baseDop, list, gb, item.storagePrices);
  if (dop === baseDop) return { price: item.price, oldPrice: item.oldPrice };
  const oldDop = item.oldPrice === null ? null : round10(toDop(item.oldPrice) * (dop / baseDop));
  return { price: fromDop(dop), oldPrice: oldDop === null ? null : fromDop(oldDop) };
}

/** ¿Tiene varios tamaños con precio distinto? (para mostrar «Desde …» en las tarjetas) */
export const hasStorageTiers = (item: { storage?: number[] | undefined }) => (item.storage?.length ?? 0) > 1;
