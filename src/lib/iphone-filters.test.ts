import { describe, expect, it } from "vitest";
import { iphones } from "./iphone-catalog";
import { emptyFilters, filterIPhones, isIPhoneOffer, type IPhone } from "./iphone-filters";
import { toDop } from "./currency";

describe("Catálogo iPhone solicitado", () => {
  it("incluye exactamente los 24 modelos solicitados en orden", () => {
    expect(iphones.map(p => p.name)).toEqual(["iPhone SE (2020)", "iPhone SE (2022)", "iPhone 11", "iPhone 11 Pro", "iPhone 11 Pro Max", "iPhone 12", "iPhone 12 mini", "iPhone 12 Pro", "iPhone 12 Pro Max", "iPhone 13", "iPhone 13 mini", "iPhone 13 Pro", "iPhone 13 Pro Max", "iPhone 14", "iPhone 14 Plus", "iPhone 14 Pro", "iPhone 14 Pro Max", "iPhone 15", "iPhone 15 Plus", "iPhone 15 Pro", "iPhone 15 Pro Max", "iPhone 16", "iPhone 16 Pro", "iPhone 16 Pro Max"]);
  });
  it("incluye precios de ejemplo y algunos modelos en oferta como en el inicio", () => {
    expect(iphones.every(p => typeof p.price === "number" && p.price > 0)).toBe(true);
    expect(iphones.find(p => p.id === "iphone-13")).toMatchObject({price: 549, oldPrice: 629});
    expect(iphones.find(p => p.id === "iphone-14")).toMatchObject({price: 649, oldPrice: 729});
    expect(iphones.filter(isIPhoneOffer)).toHaveLength(6);
  });
  it("busca automáticamente por todas las palabras sin importar mayúsculas", () => {
    expect(filterIPhones(iphones, { ...emptyFilters, query: "16 PRO MAX" }).map(p => p.name)).toEqual(["iPhone 16 Pro Max"]);
  });
  it("combina modelo, color y almacenamiento", () => {
    expect(filterIPhones(iphones, { ...emptyFilters, model: "iPhone 16 Pro", color: "Titanio desierto", storage: "1024" }).map(p => p.name)).toEqual(["iPhone 16 Pro"]);
    expect(filterIPhones(iphones, { ...emptyFilters, model: "iPhone 16 Pro", color: "Rosa" })).toHaveLength(0);
  });
  it("elimina RAM del catálogo y de los filtros", () => {
    expect("ram" in emptyFilters).toBe(false);
    expect(iphones.some(p => "ram" in p)).toBe(false);
  });
  it("filtra precios y detecta descuentos solo si ambos importes están confirmados", () => {
    const base = iphones[0];
    if (!base) throw new Error("Catálogo vacío");
    const fixtures: IPhone[] = [{ ...base, id: "a", price: 400, oldPrice: 500 }, { ...base, id: "b", price: 600, oldPrice: null }];
    expect(filterIPhones(fixtures, { ...emptyFilters, minPrice: String(toDop(300)), maxPrice: String(toDop(500)) }).map(p => p.id)).toEqual(["a"]);
    expect(fixtures.filter(isIPhoneOffer).map(p => p.id)).toEqual(["a"]);
  });
  it("filtra chips y redes comprobadas", () => {
    expect(filterIPhones(iphones, { ...emptyFilters, chip: "A18", network: "5G" }).map(p => p.name)).toEqual(["iPhone 16"]);
    expect(filterIPhones(iphones, { ...emptyFilters, network: "4G" }).map(p => p.name)).toEqual(["iPhone SE (2020)", "iPhone 11", "iPhone 11 Pro", "iPhone 11 Pro Max"]);
  });
  it("incluye capacidades de generaciones antiguas extraídas de Apple", () => {
    expect(iphones.find(p => p.name === "iPhone 11")?.storage).toEqual([64, 128, 256]);
    expect(iphones.find(p => p.name === "iPhone 11 Pro Max")?.screen).toBe(6.5);
  });
});