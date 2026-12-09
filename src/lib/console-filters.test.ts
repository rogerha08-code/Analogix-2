import { describe, expect, it } from "vitest";
import { gameConsoles } from "./console-catalog";
import { filterConsoles, consoleBrands } from "./console-filters";
import { emptyFilters } from "./iphone-filters";

describe("Catálogo de consolas solicitado", () => {
  it("incluye 15 modelos con precio, descripción y colores", () => {
    expect(gameConsoles).toHaveLength(15);
    expect(gameConsoles.every(c => c.price !== null && c.description && c.colors.length > 0)).toBe(true);
    expect(new Set(gameConsoles.map(c => c.id)).size).toBe(15);
  });
  it("respeta el orden y las marcas", () => {
    expect(gameConsoles[0]?.name).toBe("PlayStation 5 Slim");
    expect(gameConsoles[14]?.name).toBe("MSI Claw");
    expect(filterConsoles(gameConsoles, emptyFilters, "Sony")).toHaveLength(5);
    expect(filterConsoles(gameConsoles, emptyFilters, "Microsoft")).toHaveLength(3);
    expect(filterConsoles(gameConsoles, emptyFilters, "Nintendo")).toHaveLength(3);
    for (const b of consoleBrands) expect(filterConsoles(gameConsoles, emptyFilters, b).length).toBeGreaterThan(0);
  });
});
