import { describe, expect, it } from "vitest";
import { tablets } from "./tablet-catalog";
import { filterTablets, tabletBrands } from "./tablet-filters";
import { emptyFilters } from "./iphone-filters";

describe("Catálogo de tablets", () => {
  it("incluye 16 modelos con precio, descripción y colores", () => {
    expect(tablets).toHaveLength(16);
    expect(tablets.every(t => t.price !== null && t.description && t.colors.length > 0)).toBe(true);
    expect(new Set(tablets.map(t => t.id)).size).toBe(16);
  });
  it("filtra por marca y todas las marcas tienen modelos", () => {
    expect(filterTablets(tablets, emptyFilters, "Apple")).toHaveLength(4);
    expect(filterTablets(tablets, emptyFilters, "Samsung")).toHaveLength(4);
    for (const b of tabletBrands) expect(filterTablets(tablets, emptyFilters, b).length).toBeGreaterThan(0);
  });
});
