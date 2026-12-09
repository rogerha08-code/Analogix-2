import { toDop } from "./currency";

export type IPhone = {
  id: string;
  name: string;
  image: string | null;
  storage: number[];
  colors: string[];
  chip: string | null;
  screen: number | null;
  fiveG: boolean | null;
  source: string | null;
  price: number | null;
  oldPrice: number | null;
  description?: string | null;
  /** Precios exactos por almacenamiento (RD$) puestos por el administrador. */
  storagePrices?: Record<string, number>;
};

export type IPhoneFilters = {
  query: string; model: string; minPrice: string; maxPrice: string;
  color: string; storage: string; network: string; chip: string;
};

export const emptyFilters: IPhoneFilters = {
  query: "", model: "", minPrice: "", maxPrice: "", color: "", storage: "", network: "", chip: "",
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function filterIPhones(items: IPhone[], filters: IPhoneFilters): IPhone[] {
  const terms = normalize(filters.query).split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    if (!terms.every((term) => normalize(item.name).includes(term))) return false;
    if (filters.model && item.name !== filters.model) return false;
    if (filters.color && !item.colors.includes(filters.color)) return false;
    if (filters.storage && !item.storage.includes(Number(filters.storage))) return false;
    if (filters.chip && item.chip !== filters.chip) return false;
    if (filters.network && item.fiveG !== (filters.network === "5G")) return false;
    if (filters.minPrice && (item.price === null || toDop(item.price) < Number(filters.minPrice))) return false;
    if (filters.maxPrice && (item.price === null || toDop(item.price) > Number(filters.maxPrice))) return false;
    return true;
  });
}

export function isIPhoneOffer(item: IPhone) {
  return item.price !== null && item.oldPrice !== null && item.price < item.oldPrice;
}