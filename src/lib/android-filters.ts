import { filterIPhones, type IPhone, type IPhoneFilters } from "./iphone-filters";

export type AndroidBrand = "Motorola" | "HONOR" | "Google" | "OnePlus" | "OPPO" | "realme" | "Infinix" | "TECNO";
export const androidBrands: AndroidBrand[] = ["Motorola", "HONOR", "Google", "OnePlus", "OPPO", "realme", "Infinix", "TECNO"];
export type AndroidPhone = IPhone & { brand: AndroidBrand };

export function filterAndroid(items: AndroidPhone[], filters: IPhoneFilters, brand: AndroidBrand | "all" = "all") {
  const matching = new Set(filterIPhones(items, filters).map(item => item.id));
  return items.filter(item => matching.has(item.id) && (brand === "all" || item.brand === brand));
}
