import { Outlet, RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ADMIN_EMAIL, loginUser, logoutUser } from "@/lib/account";
import { fake } from "@/test/fake-supabase";
import { resetAdminData, getAdminData } from "@/lib/admin-store";
import { clearAllSales } from "@/lib/sales";
import { products } from "@/lib/catalog";
import { formatPrice } from "@/lib/currency";
import { storagePrice } from "@/lib/storage-pricing";
import { homeStorage } from "@/lib/home-storage";
import { saveStoreInfo, DEFAULT_STORE_INFO } from "@/lib/store-info";
import { usePhoneCart } from "@/components/phone-cart";
import { iphones } from "@/lib/iphone-catalog";
import { Route as AdminRoute } from "@/routes/admin";
import { Route as ContactoRoute } from "@/routes/contacto";
import { Route as IndexRoute } from "@/routes/index";

globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } root = null; rootMargin = ""; thresholds = []; } as unknown as typeof IntersectionObserver;
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
globalThis.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof matchMedia;
afterEach(cleanup);
beforeEach(() => { logoutUser(); resetAdminData(); clearAllSales(); saveStoreInfo(DEFAULT_STORE_INFO); localStorage.removeItem("analogix-cart"); });

function mount(path: string, component: () => React.ReactNode) {
  const root = createRootRoute({ component: Outlet });
  const page = createRoute({ getParentRoute: () => root, path, component });
  const home = createRoute({ getParentRoute: () => root, path: "/", component: () => null });
  const extra = ["/contacto", "/cuenta", "/admin"].filter(p => p !== path).map(p => createRoute({ getParentRoute: () => root, path: p, component: () => null }));
  const router = createRouter({ routeTree: root.addChildren(path === "/" ? [page, ...extra] : [page, home, ...extra]), history: createMemoryHistory({ initialEntries: [path] }) });
  render(<RouterProvider router={router} />);
}
const openTab = (name: string) => { const t = screen.getByRole("tab", { name }); fireEvent.mouseDown(t, { button: 0 }); fireEvent.click(t); };

describe("Inicio", () => {
  it("no tiene botón de carrito rápido en las tarjetas y el precio cambia con el almacenamiento", async () => {
    mount("/", IndexRoute.options.component as () => React.ReactNode);
    const p = products.find(x => x.id === "iphone13")!;
    const open = await screen.findByRole("button", { name: `Ver ${p.name}` });
    expect(screen.queryByRole("button", { name: `Añadir ${p.name} al carrito` })).not.toBeInTheDocument();
    fireEvent.click(open);
    const dialog = await screen.findByRole("dialog");
    const sizes = homeStorage(p.name);
    expect(sizes.length).toBeGreaterThan(1);
    expect(within(dialog).getByText(formatPrice(p.price))).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "256 GB" }));
    expect(within(dialog).getByText(formatPrice(storagePrice({ ...p, storage: sizes }, "256").price!))).toBeInTheDocument();
    expect(formatPrice(storagePrice({ ...p, storage: sizes }, "256").price!)).not.toBe(formatPrice(p.price));
  });
});

describe("Carrito: precio según almacenamiento", () => {
  it("guarda en el carrito el precio del tamaño elegido", () => {
    const phone = iphones.find(x => x.price !== null && x.storage.length > 1)!;
    const { result } = renderHook(() => usePhoneCart());
    const gb = phone.storage[1]!;
    act(() => result.current.add(phone, phone.colors[0] ?? "", String(gb)));
    expect(result.current.cart.at(-1)!.price).toBeCloseTo(storagePrice(phone, String(gb)).price!, 6);
    expect(result.current.cart.at(-1)!.price).toBeGreaterThan(phone.price!);
  });
});

describe("Contacto", () => {
  it("muestra quiénes somos, ubicación y solo los medios de contacto que existen", async () => {
    saveStoreInfo({ ...DEFAULT_STORE_INFO, whatsapp: "809-555-1234", email: "" });
    mount("/contacto", ContactoRoute.options.component as () => React.ReactNode);
    expect(await screen.findByText("QUIÉNES SOMOS")).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_STORE_INFO.address)).toBeInTheDocument();
    expect(screen.getByTitle(`Mapa: ${DEFAULT_STORE_INFO.address}`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", "https://wa.me/18095551234");
    expect(screen.queryByText("Correo")).not.toBeInTheDocument();
  });
});

describe("Panel: oferta por producto y datos del negocio", () => {
  it("pone una oferta a un solo producto y no ofrece ajustar el dólar", async () => {
    await loginUser(ADMIN_EMAIL, "roger250");
    mount("/admin", AdminRoute.options.component as () => React.ReactNode);
    await screen.findByText("Panel de administrador", { selector: "h1" });
    openTab("Ofertas");
    expect(screen.queryByText(/Oferta por categoría/)).not.toBeInTheDocument();
    fireEvent.change(await screen.findByLabelText("Buscar producto para la oferta"), { target: { value: "iPhone 15" } });
    fireEvent.click((await screen.findAllByRole("button", { name: /iPhone 15/ }))[0]!);
    fireEvent.change(await screen.findByLabelText("Descuento (%)"), { target: { value: "10" } });
    expect((screen.getByLabelText("Precio en oferta (RD$)") as HTMLInputElement).value).not.toBe("");
    fireEvent.click(screen.getByRole("button", { name: /Publicar oferta/ }));
    await waitFor(() => expect(Object.values(getAdminData().overrides).some(o => (o.oldPriceDop ?? 0) > (o.priceDop ?? 0))).toBe(true));
    expect(Object.keys(getAdminData().overrides)).toHaveLength(1);

    openTab("Ajustes");
    expect(document.body.textContent).not.toMatch(/tasa de cambio|USD/i);
    openTab("Mi negocio");
    fireEvent.change(await screen.findByLabelText("Teléfono"), { target: { value: "809-555-0000" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar datos/ }));
    await waitFor(() => expect(fake.t("store_info").find(r => r["id"] === 1)?.["phone"]).toBe("809-555-0000"));
  });
});
