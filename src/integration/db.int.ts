import { execSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";

/*
 * Prueba de integración: ejecuta los módulos REALES de la tienda contra una base de datos real con las reglas de
 * seguridad (RLS) de supabase_schema.sql, haciéndose pasar por visitante, cliente y administrador.
 * Necesita Postgres + PostgREST (ver README.md en esta carpeta). No se ejecuta con `npm test`.
 */
const SECRET = process.env["PGRST_JWT_SECRET"] ?? "super-secret-jwt-token-with-at-least-32-characters-long";
const DB = process.env["INT_DB_URL"] ?? "postgres://postgres:pw@127.0.0.1:5432/t";
const API = process.env["INT_API_URL"] ?? "http://127.0.0.1:3000";

const ADMIN = { id: "aaaaaaaa-0000-0000-0000-000000000001", email: "rogersavinon@gmail.com" };
const MARIA = { id: "bbbbbbbb-0000-0000-0000-000000000002", email: "maria@test.com" };
const LUIS = { id: "cccccccc-0000-0000-0000-000000000003", email: "luis@test.com" };

const as = vi.hoisted(() => ({ token: "" as string }));
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
function jwt(u: { id: string; email: string }) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ role: "authenticated", sub: u.id, email: u.email, exp: Math.floor(Date.now() / 1000) + 3600 });
  return `${head}.${body}.${createHmac("sha256", SECRET).update(`${head}.${body}`).digest("base64url")}`;
}
const login = (u: { id: string; email: string } | null) => { as.token = u ? jwt(u) : ""; };
const sql = (q: string) => execSync(`psql "${DB}" -qAt -v ON_ERROR_STOP=1`, { input: q }).toString().trim();

vi.mock("@/lib/supabase", async importOriginal => {
  const actual = await importOriginal<typeof import("@/lib/supabase")>();
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(process.env["INT_API_URL"] ?? "http://127.0.0.1:3000", "anon", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (as.token) h.set("Authorization", `Bearer ${as.token}`); else h.delete("Authorization");
        return fetch(String(input instanceof Request ? input.url : input).replace("/rest/v1/", "/"), { ...init, headers: h }); // PostgREST suelto no usa el prefijo /rest/v1 de Supabase
      },
    },
  });
  return { ...actual, supabase: client };
});

const eventually = (fn: () => void | Promise<void>) => vi.waitFor(fn, { timeout: 8000, interval: 100 });

beforeAll(() => {
  sql("truncate orders, order_items, reviews, product_overrides, custom_products, product_sold cascade");
  sql("delete from auth.users");
  sql(`insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
    ('${ADMIN.id}','${ADMIN.email}','{"nombre":"Roger Savinon"}',now()),
    ('${MARIA.id}','${MARIA.email}','{"nombre":"María Pérez Gómez"}',now()),
    ('${LUIS.id}','${LUIS.email}','{"nombre":"Luis Díaz"}',now())`);
});

describe("Catálogo y stock (admin)", () => {
  it("el admin guarda precios, ofertas, stock y productos nuevos; todos los visitantes los leen", async () => {
    const store = await import("@/lib/admin-store");
    login(ADMIN);
    store.saveOverride("iphone-15", { priceDop: 40000, oldPriceDop: 45000, stock: 7, tiers: { "256": 50000 }, snap: { name: "iPhone 15" } as never });
    store.saveOverride("sin-oferta", { priceDop: 9000, oldPriceDop: null });
    store.saveCustom({ id: "custom-1", category: "iphones", name: "iPhone Nuevo", image: null, storage: [128, 256], colors: ["Negro"], description: "d", priceDop: 30000, oldPriceDop: null, stock: 2, createdAt: new Date().toISOString() } as never);
    await eventually(() => { expect(sql("select count(*) from product_overrides")).toBe("2"); expect(sql("select count(*) from custom_products")).toBe("1"); });
    login(null); // visitante sin sesión
    await eventually(async () => {
      await store.refreshAdminData();
      const d = store.getAdminData();
      expect(d.overrides["iphone-15"]).toMatchObject({ priceDop: 40000, oldPriceDop: 45000, stock: 7, tiers: { "256": 50000 } });
      expect(d.overrides["sin-oferta"]).toMatchObject({ priceDop: 9000, oldPriceDop: null }); // "sin oferta" se conserva
      expect(d.custom.map(c => c.id)).toContain("custom-1");
    });
    login(ADMIN);
    store.removeOverride("sin-oferta");
    store.deleteCustom("custom-1");
    await eventually(() => { expect(sql("select count(*) from product_overrides")).toBe("1"); expect(sql("select count(*) from custom_products")).toBe("0"); });
    await store.refreshAdminData();
    expect(store.getAdminData().overrides["sin-oferta"]).toBeUndefined();
    expect(store.getAdminData().custom).toHaveLength(0);
  });

  it("un cliente NO puede cambiar precios ni stock (la base de datos lo rechaza)", async () => {
    const store = await import("@/lib/admin-store");
    login(MARIA);
    store.saveOverride("hack", { priceDop: 1 });
    await new Promise(r => setTimeout(r, 600));
    await store.refreshAdminData();
    expect(store.getAdminData().overrides["hack"]).toBeUndefined();
    expect(sql("select count(*) from product_overrides where product_id='hack'")).toBe("0");
  });

  it("copia de seguridad: exportar, reiniciar y restaurar", async () => {
    const store = await import("@/lib/admin-store");
    login(ADMIN);
    const backup = store.exportAdminBackup();
    store.resetAdminData();
    await eventually(() => { expect(sql("select count(*) from product_overrides")).toBe("0"); });
    expect(store.importAdminBackup(backup)).toEqual({ ok: true });
    await eventually(() => { expect(sql("select count(*) from product_overrides where product_id='iphone-15'")).toBe("1"); });
  });
});

describe("Datos del negocio", () => {
  it("solo el admin los cambia", async () => {
    const info = await import("@/lib/store-info");
    login(MARIA);
    info.saveStoreInfo({ ...info.DEFAULT_STORE_INFO, phone: "000-HACK" });
    await new Promise(r => setTimeout(r, 600));
    expect(sql("select phone from store_info")).not.toBe("000-HACK");
    login(ADMIN);
    info.saveStoreInfo({ ...info.DEFAULT_STORE_INFO, phone: "809-555-0000", whatsapp: "809-555-1111" });
    await eventually(() => { expect(sql("select phone from store_info")).toBe("809-555-0000"); });
    login(null);
    await info.refreshStoreInfo();
    expect(info.getStoreInfo()).toMatchObject({ phone: "809-555-0000", whatsapp: "809-555-1111" });
  });
});

describe("Compra, pedidos y reseñas", () => {
  let code = "";
  const item = { id: "iphone-15", name: "iPhone 15", qty: 2, unitDop: 40000, color: "Negro", storage: "128" };
  const base = { customer: "María Pérez Gómez", telefono: "809-555-1111", direccion: "Calle 1", provincia: "San Pedro de Macorís", municipio: "SPM", delivery: "domicilio" as const, payment: "contra-entrega" as const };

  it("sin sesión no se puede comprar", async () => {
    const { placeOrder } = await import("@/lib/sales");
    login(null);
    expect(await placeOrder({ ...base, items: [item], totalDop: 80000 })).toMatchObject({ ok: false });
  });

  it("compra correcta: genera código AX-########, guarda el pedido y descuenta stock", async () => {
    const { placeOrder, refreshSales, getSales } = await import("@/lib/sales");
    const store = await import("@/lib/admin-store");
    login(MARIA);
    const r = await placeOrder({ ...base, items: [item, { id: "otro", name: "Otro", qty: 1, unitDop: 5000 }], totalDop: 85000 });
    if (!r.ok) throw new Error(r.error);
    expect(r.code).toMatch(/^AX-\d{8}$/);
    code = r.code;
    await refreshSales();
    expect(getSales().find(s => s.code === code)).toMatchObject({ customer: "María Pérez Gómez", totalDop: 85000, status: "pendiente", provincia: "San Pedro de Macorís" });
    expect(getSales().find(s => s.code === code)!.items).toHaveLength(2);
    await store.refreshAdminData();
    expect(store.stockOf("iphone-15", store.getAdminData())).toBe(5); // override.stock 7 − 2
  });

  it("no deja comprar más de lo que hay y dice qué falta", async () => {
    const { placeOrder } = await import("@/lib/sales");
    login(MARIA);
    const r = await placeOrder({ ...base, items: [{ ...item, qty: 6 }], totalDop: 240000 });
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("solo quedan 5") });
  });

  it("cada cliente solo ve sus pedidos; el admin ve todos y cambia el estado", async () => {
    const { refreshSales, getSales, setSaleStatus } = await import("@/lib/sales");
    login(LUIS); await refreshSales();
    expect(getSales().filter(s => !s.demo)).toHaveLength(0);
    login(MARIA); setSaleStatus(code, "entregado"); await new Promise(r => setTimeout(r, 600));
    expect(sql(`select status from orders where code='${code}'`)).toBe("pendiente");
    login(ADMIN); await refreshSales();
    expect(getSales().some(s => s.code === code)).toBe(true);
    setSaleStatus(code, "enviado");
    await eventually(() => { expect(sql(`select status from orders where code='${code}'`)).toBe("enviado"); });
  });

  it("reseñas: solo con el código propio, una por producto, visibles para todos", async () => {
    const rv = await import("@/lib/community-reviews");
    login(LUIS);
    expect(await rv.checkPurchaseCode(code)).toMatchObject({ ok: false, error: expect.stringContaining("otra cuenta") });
    expect(await rv.checkPurchaseCode("hola")).toMatchObject({ ok: false });
    login(MARIA);
    expect(await rv.checkPurchaseCode(code.toLowerCase())).toMatchObject({ ok: true, code, products: ["iPhone 15", "Otro"] });
    const pub = await rv.submitReview({ code, product: "iPhone 15", rating: 5, text: "Excelente celular, llegó rápido" });
    if (!pub.ok) throw new Error(pub.error);
    expect(pub.review.author).toBe("María G.");
    expect(await rv.submitReview({ code, product: "iPhone 15", rating: 4, text: "Segunda reseña del mismo" })).toMatchObject({ ok: false });
    login(null);
    await rv.refreshReviews();
    expect(rv.useCustomerReviews).toBeTypeOf("function");
    const res = await fetch(`${API}/reviews?select=id,product,rating,text,author`).then(r => r.json()) as Record<string, unknown>[];
    expect(res).toHaveLength(1);
    // el código del pedido es privado: un visitante no puede leerlo de las reseñas
    const leak = await fetch(`${API}/reviews?select=order_code`);
    expect(leak.ok).toBe(false);
    login(MARIA);
    rv.deleteReview(pub.review.id);
    await eventually(() => { expect(sql("select count(*) from reviews")).toBe("0"); });
  });

  it("ventas de ejemplo del admin: cargar y quitar sin tocar las reales", async () => {
    const s = await import("@/lib/sales");
    login(ADMIN);
    const demo = s.generateDemoSales([{ id: "p1", name: "Producto 1", priceDop: 10000 }, { id: "p2", name: "Producto 2", priceDop: 20000 }]);
    s.replaceDemoSales(demo);
    await eventually(() => { expect(Number(sql("select count(*) from orders where demo"))).toBeGreaterThan(20); });
    expect(Number(sql("select count(*) from order_items where order_code like 'AX-DEMO%'"))).toBeGreaterThan(20);
    s.clearDemoSales();
    await eventually(() => { expect(sql("select count(*) from orders where demo")).toBe("0"); });
    expect(sql(`select count(*) from orders where code='${code}'`)).toBe("1");
  });
});
