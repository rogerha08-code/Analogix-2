import { beforeEach, describe, expect, it } from "vitest";
import { logoutUser, registerUser } from "./account";
import { REVIEW_MAX, checkPurchaseCode, deleteReview, normalizeCode, publicAuthor, submitReview, refreshReviews, useCustomerReviews } from "./community-reviews";
import { fake } from "@/test/fake-supabase";
import { renderHook, waitFor } from "@testing-library/react";

async function signUp(correo: string, nombre = "María Pérez Gómez") {
  const r = await registerUser({ nombre, correo, telefono: "", password: "contraseña123", consent: true });
  if (!r.ok) throw new Error("no se pudo registrar");
  return fake.userId(correo)!;
}
const base = { rating: 5, text: "Muy buen teléfono, llegó rápido." };

describe("Reseñas con código de compra", () => {
  beforeEach(() => logoutUser());
  it("normaliza el código y acorta el nombre público", () => {
    expect(normalizeCode(" ax 12345678 ")).toBe("AX-12345678");
    expect(normalizeCode("ax12345678")).toBe("AX-12345678");
    expect(publicAuthor("María Pérez Gómez")).toBe("María G.");
    expect(publicAuthor("Madonna")).toBe("Madonna");
  });

  it("rechaza códigos con mal formato o que no existen", async () => {
    await signUp("a@ejemplo.com");
    expect(await checkPurchaseCode("hola")).toMatchObject({ ok: false });
    expect(await checkPurchaseCode("AX-00000000")).toMatchObject({ ok: false, error: expect.stringContaining("No encontramos") });
  });

  it("exige tener sesión iniciada", async () => {
    expect(await checkPurchaseCode("AX-12345678")).toMatchObject({ ok: false, error: expect.stringContaining("Inicia sesión") });
  });

  it("publica una reseña con un código válido y solo una vez por producto", async () => {
    const id = await signUp("maria@ejemplo.com");
    fake.addOrder({ code: "AX-12345678", userId: id, items: ["iPhone 15", "AirPods 4"] });
    expect(await checkPurchaseCode("ax-12345678")).toMatchObject({ ok: true, products: ["iPhone 15", "AirPods 4"] });
    expect(await submitReview({ ...base, code: "AX-12345678", product: "iPhone 15" })).toMatchObject({ ok: true, review: { author: "María G." } });
    expect(await submitReview({ ...base, code: "AX-12345678", product: "iPhone 15" })).toMatchObject({ ok: false });
    expect(await checkPurchaseCode("AX-12345678")).toMatchObject({ ok: true, products: ["AirPods 4"] });
    expect(await submitReview({ ...base, code: "AX-12345678", product: "AirPods 4" })).toMatchObject({ ok: true });
    expect(await checkPurchaseCode("AX-12345678")).toMatchObject({ ok: false, error: expect.stringContaining("Ya dejaste") });
  });

  it("no deja usar el código de otra cuenta", async () => {
    const otra = await signUp("otra@ejemplo.com");
    fake.addOrder({ code: "AX-11111111", userId: otra, items: ["Galaxy S24"] });
    await signUp("intruso@ejemplo.com", "Pedro Intruso");
    expect(await checkPurchaseCode("AX-11111111")).toMatchObject({ ok: false, error: expect.stringContaining("otra cuenta") });
    expect(await submitReview({ ...base, code: "AX-11111111", product: "Galaxy S24" })).toMatchObject({ ok: false });
  });

  it("valida estrellas, largo del texto y el producto", async () => {
    const id = await signUp("maria@ejemplo.com");
    fake.addOrder({ code: "AX-33333333", userId: id, items: ["PS5"] });
    const c = { ...base, code: "AX-33333333", product: "PS5" };
    expect(await submitReview({ ...c, rating: 0 })).toMatchObject({ ok: false });
    expect(await submitReview({ ...c, text: "corto" })).toMatchObject({ ok: false });
    expect(await submitReview({ ...c, text: "x".repeat(REVIEW_MAX + 1) })).toMatchObject({ ok: false });
    expect(await submitReview({ ...c, product: "Otro producto" })).toMatchObject({ ok: false });
    expect(fake.t("reviews")).toHaveLength(0);
  });

  it("las reseñas se guardan en la base de datos y se pueden borrar", async () => {
    const id = await signUp("maria@ejemplo.com");
    fake.addOrder({ code: "AX-44444444", userId: id, items: ["Switch OLED"] });
    const r = await submitReview({ ...base, code: "AX-44444444", product: "Switch OLED" });
    if (!r.ok) throw new Error("debía publicarse");
    expect(fake.t("reviews")).toHaveLength(1);
    await refreshReviews();
    const { result } = renderHook(() => useCustomerReviews());
    await waitFor(() => expect(result.current.map(x => x.id)).toContain(r.review.id));
    expect(result.current.find(x => x.id === r.review.id)!.account).toBe(id);
    deleteReview(r.review.id);
    await waitFor(() => expect(fake.t("reviews")).toHaveLength(0));
    expect(result.current).toHaveLength(0);
  });
});
