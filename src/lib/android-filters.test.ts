import { describe, expect, it } from "vitest";
import { androidPhones } from "./android-catalog";
import { filterAndroid } from "./android-filters";
import { emptyFilters } from "./iphone-filters";

describe("Catálogo Android solicitado", () => {
  it("incluye 24 modelos con precio y descripción", () => {
    expect(androidPhones).toHaveLength(24);
    expect(androidPhones.every(p => p.price !== null && p.description && p.colors.length > 0)).toBe(true);
  });
  it("respeta el orden y las marcas", () => {
    expect(androidPhones[0]?.name).toBe("Motorola Edge 60 Pro");
    expect(androidPhones[23]?.name).toBe("TECNO Camon 40 Pro 5G");
    expect(filterAndroid(androidPhones, emptyFilters, "Google")).toHaveLength(4);
    expect(filterAndroid(androidPhones, emptyFilters, "Motorola")).toHaveLength(6);
    expect(filterAndroid(androidPhones, emptyFilters, "HONOR")).toHaveLength(4);
  });
});
