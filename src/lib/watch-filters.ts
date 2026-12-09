import { filterIPhones, type IPhone, type IPhoneFilters } from "./iphone-filters";

export type WatchBrand = "Apple" | "Samsung" | "Google" | "Xiaomi" | "Huawei" | "Garmin" | "Amazfit";
export const watchBrands: WatchBrand[] = ["Apple", "Samsung", "Google", "Xiaomi", "Huawei", "Garmin", "Amazfit"];
// Mismo formato que los celulares (para reutilizar filtros, tarjetas y carrito). "spec" es la línea corta de características.
export type SmartWatch = IPhone & { brand: WatchBrand; spec: string };

export function filterWatches(items: SmartWatch[], filters: IPhoneFilters, brand: WatchBrand | "all" = "all") {
  const matching = new Set(filterIPhones(items, filters).map(item => item.id));
  return items.filter(item => matching.has(item.id) && (brand === "all" || item.brand === brand));
}
