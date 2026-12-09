import { filterIPhones, type IPhone, type IPhoneFilters } from "./iphone-filters";

export type ConsoleBrand = "Sony" | "Microsoft" | "Nintendo" | "Valve" | "ASUS" | "Lenovo" | "MSI";
export const consoleBrands: ConsoleBrand[] = ["Sony", "Microsoft", "Nintendo", "Valve", "ASUS", "Lenovo", "MSI"];
// Mismo formato que los celulares (para reutilizar filtros, tarjetas y carrito). "spec" es la línea corta de características.
export type GameConsole = IPhone & { brand: ConsoleBrand; spec: string };

export function filterConsoles(items: GameConsole[], filters: IPhoneFilters, brand: ConsoleBrand | "all" = "all") {
  const matching = new Set(filterIPhones(items, filters).map(item => item.id));
  return items.filter(item => matching.has(item.id) && (brand === "all" || item.brand === brand));
}
