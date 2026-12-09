import { describe, expect, it } from "vitest";
import { samsungPhones } from "./samsung-catalog";
import { filterSamsung } from "./samsung-filters";
import { emptyFilters, isIPhoneOffer } from "./iphone-filters";
import { toDop } from "./currency";

describe("Catálogo Samsung solicitado", () => {
  it("incluye los 24 modelos exactos en el orden solicitado", () => {
    expect(samsungPhones.map(p => p.name)).toEqual(["A14", "A15", "A16", "A25", "A26", "A34", "A35", "A36", "A54", "A55", "A56", "S21", "S21 Ultra", "S22", "S22 Ultra", "S23", "S23 Ultra", "S24", "S24 Ultra", "S25", "S25 Ultra", "Z Flip6", "Z Flip7", "Z Fold7"].map(m => `Samsung Galaxy ${m}`));
  });
  it("separa 11 Galaxy A, 10 Galaxy S y 3 Galaxy Z", () => {
    expect(filterSamsung(samsungPhones, emptyFilters, "A")).toHaveLength(11);
    expect(filterSamsung(samsungPhones, emptyFilters, "S")).toHaveLength(10);
    expect(filterSamsung(samsungPhones, emptyFilters, "Z")).toHaveLength(3);
  });
  it("busca por todas las palabras y combina la serie", () => {
    expect(filterSamsung(samsungPhones, { ...emptyFilters, query: "S25 ULTRA" }, "S").map(p => p.name)).toEqual(["Samsung Galaxy S25 Ultra"]);
    expect(filterSamsung(samsungPhones, { ...emptyFilters, query: "S25" }, "A")).toHaveLength(0);
  });
  it("combina color, capacidad y rango de precio", () => {
    expect(filterSamsung(samsungPhones, { ...emptyFilters, model: "Samsung Galaxy Z Fold7", color: "Azul", storage: "1024", minPrice: String(toDop(1700)), maxPrice: String(toDop(1800)) }).map(p => p.id)).toEqual(["galaxy-z-fold7"]);
  });
  it("incluye descuentos y mantiene precios comunes con el inicio", () => {
    expect(samsungPhones.filter(isIPhoneOffer)).toHaveLength(8);
    expect(samsungPhones.find(p => p.id === "galaxy-a56")).toMatchObject({ price: 399, oldPrice: 449 });
    expect(samsungPhones.find(p => p.id === "galaxy-s22")).toMatchObject({ price: 449, oldPrice: 549 });
  });
  it("no añade RAM", () => {
    expect(samsungPhones.some(p => "ram" in p)).toBe(false);
  });
});