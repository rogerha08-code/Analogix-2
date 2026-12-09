import { Outlet, RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CheckoutDialog } from "@/components/checkout-dialog";
import type { PhoneCartItem } from "@/components/phone-cart";
import { loginUser, logoutUser, registerUser, updateProfile } from "@/lib/account";
import { formatPrice, toDop } from "@/lib/currency";
import { clearAllSales, getSales } from "@/lib/sales";
import { defaultStock, getAdminData, getStock, resetAdminData, saveOverride } from "@/lib/admin-store";

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
afterEach(cleanup);
beforeEach(() => localStorage.clear());

// Un artículo de US$ 399 en el catálogo base.
const cart: PhoneCartItem[] = [{ key: "a|Negro|256", id: "a", name: "Galaxy A56", image: null, price: 399, color: "Negro", storage: "256", qty: 1 }];

/** Para comprar hay que iniciar sesión: crea (si hace falta) y entra con una cuenta de prueba. */
async function signIn() {
  await act(async () => {
    await registerUser({ nombre: "Pedro Martínez", correo: "pedro@correo.com", telefono: "(809) 555-1234", password: "clave-segura-1", consent: true });
    await loginUser("pedro@correo.com", "clave-segura-1");
  });
}

async function openCheckout(opts: { guest?: boolean; keepSession?: boolean } = {}) {
  if (opts.guest) act(() => logoutUser()); else if (!opts.keepSession) await signIn();
  const root = createRootRoute({ component: Outlet });
  const page = createRoute({ getParentRoute: () => root, path: "/", component: () => <CheckoutDialog open onOpenChange={() => {}} cart={cart} onPaid={() => {}} /> });
  const router = createRouter({ routeTree: root.addChildren([page]), history: createMemoryHistory({ initialEntries: ["/"] }) });
  render(<RouterProvider router={router} />);
  await screen.findByText(opts.guest ? "Inicia sesión para comprar" : "Finalizar compra");
}

describe("Checkout", () => {
  it("muestra los precios en pesos dominicanos (RD$) y no ofrece transferencia", async () => {
    await openCheckout();
    expect(toDop(399)).toBe(23940);
    expect(formatPrice(399)).toBe("RD$ 23,940");
    expect(screen.getAllByText("RD$ 23,940.00").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/transferencia/i);
    expect(screen.getByLabelText(/Tarjeta/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Contra entrega/)).toBeInTheDocument();
  });

  it("con recogida en tienda no pide dirección ni muestra costo de envío", async () => {
    await openCheckout();
    expect(screen.getByLabelText("Dirección de entrega")).toBeInTheDocument();
    expect(screen.getByText("Costo de envío")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Recogida en tienda/));
    expect(screen.queryByLabelText("Dirección de entrega")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Provincia")).not.toBeInTheDocument();
    expect(screen.queryByText("Costo de envío")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Pagar en tienda/)).toBeInTheDocument();
  });

  it("con sesión iniciada autocompleta la tarjeta guardada con el nombre que tiene", async () => {
    await act(async () => { await registerUser({ nombre: "Juan Pérez", correo: "juan@correo.com", telefono: "(809) 555-1234", password: "clave-segura-1", consent: true }); });
    act(() => updateProfile({ card: { holder: "JUAN PEREZ", last4: "4242", expiry: "12/30", brand: "Visa" } }));
    await openCheckout({ keepSession: true });
    expect(screen.getByLabelText("Nombre en la tarjeta")).toHaveValue("JUAN PEREZ");
    expect(screen.getByLabelText("Vencimiento")).toHaveValue("12/30");
    expect(screen.getByLabelText("Número de tarjeta")).toHaveValue("•••• •••• •••• 4242");
    expect(screen.getByLabelText("Nombre completo")).toHaveValue("Juan Pérez");
    // "Usar otra" vuelve a pedir todos los datos de la tarjeta.
    fireEvent.click(screen.getByRole("button", { name: "Usar otra" }));
    expect(screen.getByLabelText("Número de tarjeta")).toHaveValue("");
    expect(screen.getByLabelText("Nombre en la tarjeta")).toHaveValue("");
  });

  it("al confirmar una compra la registra para el panel de administrador y descuenta el stock", async () => {
    clearAllSales(); resetAdminData();
    saveOverride("a", { stock: 5 });
    await openCheckout();
    fireEvent.click(screen.getByLabelText(/Recogida en tienda/));
    fireEvent.change(screen.getByLabelText("Nombre completo"), { target: { value: "Pedro Martínez" } });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "pedro@correo.com" } });
    fireEvent.change(screen.getByLabelText("Número de teléfono"), { target: { value: "8095551234" } });
    fireEvent.click(screen.getByLabelText(/Pagar en tienda/));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    await waitFor(() => expect(getSales()).toHaveLength(1), { timeout: 8000 });
    expect(getSales()[0]).toMatchObject({ customer: "Pedro Martínez", payment: "contra-entrega", delivery: "tienda", status: "pendiente", items: [{ id: "a", qty: 1, unitDop: 23940 }] });
    expect(getSales()[0]!.totalDop).toBe(23940);
    expect(getAdminData().overrides["a"]?.stock).toBe(4);
  }, 15000);

  it("sin sesión iniciada no deja comprar y pide iniciar sesión", async () => {
    clearAllSales();
    await openCheckout({ guest: true });
    expect(screen.getByText("Inicia sesión para comprar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Iniciar sesión o crear cuenta/ })).toBeInTheDocument();
    expect(screen.queryByLabelText("Nombre completo")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmar compra" })).not.toBeInTheDocument();
    expect(getSales()).toHaveLength(0);
  });

  it("todo producto tiene stock automático y no se vende si está agotado", async () => {
    clearAllSales(); resetAdminData();
    expect(getStock("a")).toBe(defaultStock("a"));
    expect(getStock("a")).toBeGreaterThanOrEqual(5);
    saveOverride("a", { stock: 0 });
    await openCheckout();
    fireEvent.click(screen.getByLabelText(/Recogida en tienda/));
    fireEvent.change(screen.getByLabelText("Nombre completo"), { target: { value: "Pedro Martínez" } });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "pedro@correo.com" } });
    fireEvent.change(screen.getByLabelText("Número de teléfono"), { target: { value: "8095551234" } });
    fireEvent.click(screen.getByLabelText(/Pagar en tienda/));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    await new Promise(r => setTimeout(r, 300));
    expect(getSales()).toHaveLength(0);
    expect(getStock("a")).toBe(0);
  });

  it("al comprar un producto sin stock definido se descuenta del stock automático", async () => {
    clearAllSales(); resetAdminData();
    const before = getStock("a");
    await openCheckout();
    fireEvent.click(screen.getByLabelText(/Recogida en tienda/));
    fireEvent.change(screen.getByLabelText("Nombre completo"), { target: { value: "Pedro Martínez" } });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "pedro@correo.com" } });
    fireEvent.change(screen.getByLabelText("Número de teléfono"), { target: { value: "8095551234" } });
    fireEvent.click(screen.getByLabelText(/Pagar en tienda/));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    await waitFor(() => expect(getSales()).toHaveLength(1), { timeout: 8000 });
    expect(getStock("a")).toBe(before - 1);
  }, 15000);
});
