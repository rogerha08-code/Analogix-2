import { Outlet, RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ADMIN_EMAIL, isAdmin, loginUser, logoutUser, registerUser, useAccount } from "@/lib/account";
import { applyDiscount, removeOffers } from "@/lib/admin-actions";
import { bySale, dailySeries, inRange, kpis, topProducts } from "@/lib/admin-analytics";
import { buildRows } from "@/lib/admin-registry";
import { adminOfferProducts, applyAdmin, getAdminData, resetAdminData, saveOverride, type AdminData } from "@/lib/admin-store";
import { toDop } from "@/lib/currency";
import { clearAllSales, generateDemoSales, getSales, type Sale } from "@/lib/sales";
import { Route as AdminRoute } from "@/routes/admin";
import { iphones } from "@/lib/iphone-catalog";

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
afterEach(cleanup);
beforeEach(() => { logoutUser(); resetAdminData(); clearAllSales(); });

async function openAdmin() {
  const root = createRootRoute({ component: Outlet });
  const admin = createRoute({ getParentRoute: () => root, path: "/admin", component: AdminRoute.options.component });
  const home = createRoute({ getParentRoute: () => root, path: "/", component: () => null });
  const cuenta = createRoute({ getParentRoute: () => root, path: "/cuenta", component: () => null });
  const router = createRouter({ routeTree: root.addChildren([admin, home, cuenta]), history: createMemoryHistory({ initialEntries: ["/admin"] }) });
  render(<RouterProvider router={router} />);
}
const openTab = (name: string) => { const t = screen.getByRole("tab", { name }); fireEvent.mouseDown(t, { button: 0 }); fireEvent.click(t); };

describe("Cuenta de administrador", () => {
  it("inicia sesión con el correo y contraseña del administrador y tiene rol admin", async () => {
    expect((await loginUser(ADMIN_EMAIL, "roger250")).ok).toBe(true);
    const { result } = renderHook(() => useAccount());
    expect(result.current.user?.correo).toBe(ADMIN_EMAIL);
    expect(result.current.user?.role).toBe("admin");
    expect(isAdmin(result.current.user)).toBe(true);
  });
  it("rechaza una contraseña incorrecta", async () => {
    expect((await loginUser(ADMIN_EMAIL, "otra-clave")).ok).toBe(false);
  });
  it("un usuario normal no es admin", async () => {
    const r = await registerUser({ nombre: "Ana Gómez", correo: "ana@correo.com", telefono: "(809) 555-0000", password: "clave-segura-1", consent: true });
    expect(r.ok).toBe(true);
    expect(isAdmin(null)).toBe(false);
  });
});

describe("Panel /admin", () => {
  it("bloquea el acceso a quien no es administrador", async () => {
    await openAdmin();
    expect(await screen.findByText("Acceso restringido")).toBeInTheDocument();
    expect(screen.queryByText("Resumen")).not.toBeInTheDocument();
  });

  it("muestra el panel al administrador, carga ventas de ejemplo y agrega un producto", async () => {
    await loginUser(ADMIN_EMAIL, "roger250");
    await openAdmin();
    await waitFor(() => expect(screen.getByText("Panel de administrador", { selector: "h1" })).toBeInTheDocument());
    fireEvent.click(await screen.findByRole("button", { name: "Cargar ventas de ejemplo" }));
    await waitFor(() => expect(getSales().length).toBeGreaterThan(20));
    expect(await screen.findByText("Productos más vendidos")).toBeInTheDocument();

    openTab("Productos");
    fireEvent.click(await screen.findByRole("button", { name: /Agregar celular/ }));
    fireEvent.change(await screen.findByLabelText("Nombre"), { target: { value: "Galaxy A36 Test" } });
    fireEvent.change(screen.getByLabelText("Precio actual (RD$)"), { target: { value: "25000" } });
    fireEvent.change(screen.getByLabelText("Precio anterior (oferta)"), { target: { value: "30000" } });
    expect(screen.getByText(/En oferta: -17%/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(getAdminData().custom).toHaveLength(1));
    expect(getAdminData().custom[0]).toMatchObject({ name: "Galaxy A36 Test", priceDop: 25000, oldPriceDop: 30000, category: "android" });
  });
});

describe("Cambios del administrador sobre el catálogo", () => {
  const empty: AdminData = { overrides: {}, custom: [] };
  const base = iphones.find(p => p.price !== null)!;

  it("cambia precio, crea oferta y oculta productos", () => {
    const d: AdminData = { overrides: { [base.id]: { priceDop: 20000, oldPriceDop: 25000 } }, custom: [] };
    const out = applyAdmin("iphones", iphones, d).find(p => p.id === base.id)!;
    expect(toDop(out.price!)).toBe(20000);
    expect(toDop(out.oldPrice!)).toBe(25000);
    const hidden: AdminData = { overrides: { [base.id]: { hidden: true } }, custom: [] };
    expect(applyAdmin("iphones", iphones, hidden).some(p => p.id === base.id)).toBe(false);
    expect(applyAdmin("iphones", iphones, empty)).toHaveLength(iphones.length);
  });

  it("agrega productos nuevos solo a su categoría", () => {
    const d: AdminData = { overrides: {}, custom: [{ id: "custom-x", category: "samsung", name: "Nuevo", image: null, storage: [128], colors: ["Negro"], description: "", priceDop: 30000, oldPriceDop: null, stock: 5, createdAt: "" }] };
    expect(applyAdmin("samsung", [], d).map(p => p.id)).toEqual(["custom-x"]);
    expect(applyAdmin("iphones", [], d)).toHaveLength(0);
    expect(toDop(applyAdmin("samsung", [], d)[0]!.price!)).toBe(30000);
  });

  it("descuento masivo y quitar ofertas", () => {
    const rows = buildRows(getAdminData()).filter(r => r.category === "iphones" && r.priceDop).slice(0, 2);
    const before = rows.map(r => r.priceDop!);
    expect(applyDiscount(rows, 20)).toBe(2);
    const after = buildRows(getAdminData()).filter(r => rows.some(x => x.id === r.id));
    after.forEach((r, i) => { expect(r.oldPriceDop).toBe(before[i]); expect(r.priceDop!).toBeLessThan(before[i]!); });
    removeOffers(after);
    buildRows(getAdminData()).filter(r => rows.some(x => x.id === r.id)).forEach((r, i) => { expect(r.priceDop).toBe(before[i]); expect(r.oldPriceDop).toBeNull(); });
  });

  it("las ofertas creadas por el admin aparecen en el inicio", () => {
    const row = buildRows(getAdminData()).find(r => r.category === "iphones" && r.priceDop && r.image)!;
    saveOverride(row.id, { priceDop: row.priceDop! - 1000, oldPriceDop: row.priceDop!, snap: row.snap });
    expect(adminOfferProducts(getAdminData()).some(p => p.id === `admin-${row.id}`)).toBe(true);
  });
});

describe("Analíticas de ventas", () => {
  const now = new Date("2026-11-20T12:00:00");
  const mk = (code: string, daysAgo: number, items: Sale["items"], status: Sale["status"] = "entregado"): Sale => {
    const d = new Date(now); d.setDate(d.getDate() - daysAgo);
    return { code, createdAt: d.toISOString(), customer: "X", correo: null, items, totalDop: items.reduce((n, i) => n + i.qty * i.unitDop, 0), payment: "tarjeta", delivery: "tienda", provincia: "", status };
  };
  const sales = [
    mk("a", 0, [{ id: "p1", name: "P1", qty: 2, unitDop: 1000 }]),
    mk("b", 3, [{ id: "p2", name: "P2", qty: 1, unitDop: 5000 }, { id: "p1", name: "P1", qty: 1, unitDop: 1000 }]),
    mk("c", 40, [{ id: "p1", name: "P1", qty: 1, unitDop: 1000 }]),
    mk("d", 1, [{ id: "p3", name: "P3", qty: 9, unitDop: 100 }], "cancelado"),
  ];
  it("calcula KPIs, período anterior y excluye cancelados", () => {
    const cur = inRange(sales, 30, now);
    expect(cur.map(s => s.code).sort()).toEqual(["a", "b"]);
    expect(kpis(cur)).toEqual({ revenue: 8000, orders: 2, units: 4, avg: 4000 });
    expect(inRange(sales, 30, now, 1).map(s => s.code)).toEqual(["c"]);
  });
  it("arma la serie diaria, el top de productos y los métodos de pago", () => {
    const cur = inRange(sales, 30, now);
    const s = dailySeries(cur, 7, now);
    expect(s).toHaveLength(7);
    expect(s.reduce((n, x) => n + x.revenue, 0)).toBe(8000);
    expect(topProducts(cur)[0]).toMatchObject({ id: "p1", units: 3, revenue: 3000 });
    expect(bySale(cur, x => x.payment)).toEqual([{ name: "tarjeta", value: 8000 }]);
  });
  it("las ventas de ejemplo son estables y usan los productos dados", () => {
    const list = generateDemoSales([{ id: "a", name: "A", priceDop: 100 }, { id: "b", name: "B", priceDop: 200 }], 30, now);
    expect(list.length).toBeGreaterThan(10);
    expect(list.every(s => s.items.every(i => ["a", "b"].includes(i.id)))).toBe(true);
    expect(generateDemoSales([{ id: "a", name: "A", priceDop: 100 }, { id: "b", name: "B", priceDop: 200 }], 30, now)).toEqual(list);
  });
});
