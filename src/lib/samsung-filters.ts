import { filterIPhones, type IPhone, type IPhoneFilters } from "./iphone-filters";

export type GalaxySeries = "A" | "S" | "Z";
export type SamsungPhone = IPhone & { series: GalaxySeries };

export function filterSamsung(items: SamsungPhone[], filters: IPhoneFilters, series: GalaxySeries | "all" = "all") {
  const matching = new Set(filterIPhones(items, filters).map(item => item.id));
  return items.filter(item => matching.has(item.id) && (series === "all" || item.series === series));
}