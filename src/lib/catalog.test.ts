import { describe, expect, it } from "vitest";
import { products } from "./catalog";
import { homeOffers } from "./home-offers";

describe("Catálogo solicitado", () => {
  it("incluye las ocho familias de celulares sin modelos ficticios", () => {
    expect(products.map((product) => product.name)).toEqual([
      "Redmi Note 13", "POCO X6", "Galaxy S22", "Galaxy S23", "Galaxy S24", "Galaxy A56", "iPhone 13", "iPhone 14",
    ]);
    expect(new Set(products.map((product) => product.id)).size).toBe(8);
  });

  it("muestra los destacados a precio normal, sin oferta", () => {
    expect(products.every((product) => product.oldPrice === null && product.offer === false)).toBe(true);
  });
});

describe("Ofertas de la página de inicio", () => {
  it("usa el nombre Rojo para el color rojo", () => {
    expect(homeOffers.flatMap((product) => product.colors)).not.toContain("(PRODUCT)RED");
    expect(homeOffers.find((product) => product.id === "offer-iphone-11")?.colors).toContain("Rojo");
  });
});