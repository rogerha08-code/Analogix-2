import { describe, expect, it } from "vitest";
import { xiaomiPhones } from "./xiaomi-catalog";
import { filterXiaomi } from "./xiaomi-filters";
import { emptyFilters } from "./iphone-filters";

describe("Catálogo Xiaomi solicitado", () => {
  it("incluye los 24 modelos exactos en el orden solicitado", () => {
    expect(xiaomiPhones.map(p => p.name)).toEqual(["Xiaomi 15 Ultra", "Xiaomi 15", "Xiaomi 15T Pro", "Xiaomi 15T", "Xiaomi 14 Ultra", "Xiaomi 14T Pro", "Xiaomi 14T", "Xiaomi 14", "Redmi Note 14 Pro+ 5G", "Redmi Note 14 Pro 5G", "Redmi Note 14 Pro", "Redmi Note 14 5G", "Redmi Note 14", "Redmi Note 14S", "Redmi Note 13 Pro+ 5G", "Redmi Note 13 Pro 5G", "Redmi Note 13", "Redmi 15", "Redmi 15C", "Redmi 14C", "Redmi 13", "Redmi 13C", "Redmi A5", "Redmi A3"]);
  });
  it("separa 8 Xiaomi, 9 Redmi Note y 7 Redmi", () => {
    expect(filterXiaomi(xiaomiPhones, emptyFilters, "Xiaomi")).toHaveLength(8);
    expect(filterXiaomi(xiaomiPhones, emptyFilters, "Redmi Note")).toHaveLength(9);
    expect(filterXiaomi(xiaomiPhones, emptyFilters, "Redmi")).toHaveLength(7);
  });
  it("todos tienen precio y descripción", () => {
    expect(xiaomiPhones.every(p => p.price !== null && p.description && p.colors.length > 0)).toBe(true);
  });
  it("busca por todas las palabras", () => {
    expect(filterXiaomi(xiaomiPhones, { ...emptyFilters, query: "15 ultra" }).map(p => p.name)).toEqual(["Xiaomi 15 Ultra"]);
  });
});
