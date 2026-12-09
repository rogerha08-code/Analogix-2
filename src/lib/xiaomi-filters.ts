import { filterIPhones, type IPhone, type IPhoneFilters } from "./iphone-filters";

export type XiaomiSeries = "Xiaomi" | "Redmi Note" | "Redmi";
export type XiaomiPhone = IPhone & { series: XiaomiSeries };

export function filterXiaomi(items: XiaomiPhone[], filters: IPhoneFilters, series: XiaomiSeries | "all" = "all") {
  const matching = new Set(filterIPhones(items, filters).map(item => item.id));
  return items.filter(item => matching.has(item.id) && (series === "all" || item.series === series));
}
