import { Outlet, RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Route as CuentaRoute } from "@/routes/cuenta";

// jsdom no trae ResizeObserver (los navegadores sí); Radix lo necesita para el checkbox.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };

afterEach(cleanup);

async function openCuenta() {
  // El layout raíz real es un documento <html> completo; para probar solo la página uso un raíz mínimo.
  const root = createRootRoute({ component: Outlet });
  const cuenta = createRoute({ getParentRoute: () => root, path: "/cuenta", component: CuentaRoute.options.component });
  const home = createRoute({ getParentRoute: () => root, path: "/", component: () => null });
  const router = createRouter({ routeTree: root.addChildren([cuenta, home]), history: createMemoryHistory({ initialEntries: ["/cuenta"] }) });
  render(<RouterProvider router={router} />);
  await screen.findByText("Compra más rápido con tu cuenta");
}

describe("Página /cuenta", () => {
  it("muestra login/registro y abre el aviso en una ventana", async () => {
    await openCuenta();
    expect(screen.getByRole("tab", { name: "Iniciar sesión" })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Crear cuenta" }), { button: 0 });
    fireEvent.click(screen.getByRole("tab", { name: "Crear cuenta" }));
    const submit = await screen.findByRole("button", { name: "Crear mi cuenta" });
    expect(submit).toBeDisabled();
    fireEvent.click(await screen.findByRole("checkbox"));
    expect(await screen.findByText("Aviso de responsabilidad y consentimiento", { selector: "h2" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Acepto el aviso" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Crear mi cuenta" })).toBeEnabled());
    expect(document.body.textContent).not.toMatch(/navegador|HTTPS/i);
  });
});
