import { describe, expect, it } from "vitest";
import { smartWatches } from "./watch-catalog";
import { filterWatches, watchBrands } from "./watch-filters";
import { emptyFilters } from "./iphone-filters";

describe("Catálogo de relojes inteligentes", () => {
  it("incluye 24 modelos con precio, descripción y colores", () => {
    expect(smartWatches).toHaveLength(24);
    expect(smartWatches.every(w => w.price !== null && w.description && w.colors.length > 0)).toBe(true);
  });
  it("no repite ids y todas las marcas tienen modelos", () => {
    expect(new Set(smartWatches.map(w => w.id)).size).toBe(24);
    for (const brand of watchBrands) expect(filterWatches(smartWatches, emptyFilters, brand).length).toBeGreaterThan(0);
  });
  it("filtra por marca y por búsqueda", () => {
    expect(filterWatches(smartWatches, emptyFilters, "Apple")).toHaveLength(6);
    expect(filterWatches(smartWatches, { ...emptyFilters, query: "ultra" })).toHaveLength(3);
  });
});
