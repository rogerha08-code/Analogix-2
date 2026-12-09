import { filterIPhones, type IPhone, type IPhoneFilters } from "./iphone-filters";

export type HeadphoneBrand = "Apple" | "Sony" | "JBL" | "Beats" | "Bose" | "Huawei" | "Soundcore" | "Skullcandy" | "Sennheiser";
export const headphoneBrands: HeadphoneBrand[] = ["Apple", "Sony", "JBL", "Beats", "Bose", "Huawei", "Soundcore", "Skullcandy", "Sennheiser"];
// Mismo formato que los celulares (para reutilizar filtros, tarjetas y carrito). "spec" es la línea corta de características.
export type Headphone = IPhone & { brand: HeadphoneBrand; spec: string };

export function filterHeadphones(items: Headphone[], filters: IPhoneFilters, brand: HeadphoneBrand | "all" = "all") {
  const matching = new Set(filterIPhones(items, filters).map(item => item.id));
  return items.filter(item => matching.has(item.id) && (brand === "all" || item.brand === brand));
}
