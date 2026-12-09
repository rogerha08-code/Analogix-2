import { filterIPhones, type IPhone, type IPhoneFilters } from "./iphone-filters";

export type TabletBrand = "Apple" | "Samsung" | "Xiaomi" | "Lenovo" | "Huawei" | "Honor";
export const tabletBrands: TabletBrand[] = ["Apple", "Samsung", "Xiaomi", "Lenovo", "Huawei", "Honor"];
// Mismo formato que los celulares (para reutilizar filtros, tarjetas y carrito). "spec" es la línea corta de características.
export type Tablet = IPhone & { brand: TabletBrand; spec: string };

export function filterTablets(items: Tablet[], filters: IPhoneFilters, brand: TabletBrand | "all" = "all") {
  const matching = new Set(filterIPhones(items, filters).map(item => item.id));
  return items.filter(item => matching.has(item.id) && (brand === "all" || item.brand === brand));
}
