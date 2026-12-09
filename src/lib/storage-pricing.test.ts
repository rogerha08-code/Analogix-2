import { describe, expect, it } from "vitest";
import { products } from "./catalog";
import { fromDop, toDop } from "./currency";
import { homeOffers } from "./home-offers";
import { homeStorage } from "./home-storage";
import { storagePrice, variantDop } from "./storage-pricing";

describe("Precio por almacenamiento", () => {
  it("cada escalón de almacenamiento sube 12 % (redondeado a 10 pesos)", () => {
    expect(variantDop(100000, [128, 256, 512], 128)).toBe(100000);
    expect(variantDop(100000, [128, 256, 512], 256)).toBe(112000);
    expect(variantDop(100000, [128, 256, 512], 512)).toBe(124000);
  });
  it("respeta el precio exacto que fija el administrador", () => {
    expect(variantDop(100000, [128, 256], 256, { "256": 135000 })).toBe(135000);
  });
  it("cambia el precio y la oferta según el almacenamiento elegido", () => {
    const item = { price: fromDop(50000), oldPrice: fromDop(60000), storage: [128, 256] };
    expect(storagePrice(item, "128")).toEqual({ price: item.price, oldPrice: item.oldPrice });
    const v = storagePrice(item, "256");
    expect(toDop(v.price!)).toBe(56000);
    expect(toDop(v.oldPrice!)).toBe(67200); // la oferta mantiene la misma proporción
  });
  it("no cambia nada si el producto tiene un solo tamaño o no tiene precio", () => {
    expect(storagePrice({ price: 100, oldPrice: null, storage: [128] }, "128").price).toBe(100);
    expect(storagePrice({ price: null, oldPrice: null, storage: [128, 256] }, "256").price).toBeNull();
    expect(storagePrice({ price: 100, oldPrice: null }, "256").price).toBe(100);
  });
  it("todos los celulares del inicio tienen tamaños de almacenamiento", () => {
    for (const p of [...products, ...homeOffers]) expect(p.storage ?? homeStorage(p.name), p.name).not.toHaveLength(0);
  });
});
