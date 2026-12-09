import { describe, expect, it } from "vitest";
import { headphones } from "./headphone-catalog";
import { filterHeadphones, headphoneBrands } from "./headphone-filters";
import { emptyFilters } from "./iphone-filters";

describe("Catálogo de audífonos solicitado", () => {
  it("incluye 15 modelos con precio, descripción y colores", () => {
    expect(headphones).toHaveLength(15);
    expect(headphones.every(h => h.price !== null && h.description && h.colors.length > 0)).toBe(true);
    expect(new Set(headphones.map(h => h.id)).size).toBe(15);
  });
  it("respeta el orden y las marcas", () => {
    expect(headphones[0]?.name).toBe("AirPods Pro 3");
    expect(headphones[14]?.name).toBe("Sennheiser Momentum 4 Wireless");
    expect(filterHeadphones(headphones, emptyFilters, "Apple")).toHaveLength(2);
    expect(filterHeadphones(headphones, emptyFilters, "JBL")).toHaveLength(3);
    expect(filterHeadphones(headphones, emptyFilters, "Bose")).toHaveLength(2);
    for (const b of headphoneBrands) expect(filterHeadphones(headphones, emptyFilters, b).length).toBeGreaterThan(0);
  });
});
