import { Outlet, RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Route as ResenasRoute } from "@/routes/resenas";
import { logoutUser, registerUser } from "@/lib/account";
import { fake } from "@/test/fake-supabase";

// jsdom no trae estos observadores (los navegadores sí); Radix y el carrusel los necesitan.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } root = null; rootMargin = ""; thresholds = []; } as never;

beforeEach(() => logoutUser());
afterEach(cleanup);

async function openResenas() {
  const root = createRootRoute({ component: Outlet });
  const page = createRoute({ getParentRoute: () => root, path: "/resenas", component: ResenasRoute.options.component });
  const other = createRoute({ getParentRoute: () => root, path: "/$x", component: () => null });
  const router = createRouter({ routeTree: root.addChildren([page, other]), history: createMemoryHistory({ initialEntries: ["/resenas"] }) });
  render(<RouterProvider router={router} />);
  await screen.findByText("Reseñas de clientes", { selector: "h1" });
}

describe("Página /resenas", () => {
  it("sin sesión pide iniciar sesión y muestra el carrusel", async () => {
    await openResenas();
    expect(screen.getByRole("region", { name: "Reseñas de clientes" })).toBeInTheDocument();
    expect(screen.getByText("Inicia sesión para dejar tu reseña")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Escribe el código/)).not.toBeInTheDocument();
  });

  it("con sesión: verifica el código y publica la reseña en el carrusel", async () => {
    const r = await registerUser({ nombre: "María Pérez", correo: "maria@ejemplo.com", telefono: "", password: "contraseña123", consent: true });
    expect(r.ok).toBe(true);
    fake.addOrder({ code: "AX-12345678", userId: fake.userId("maria@ejemplo.com"), items: ["iPhone 15"] });
    await openResenas();
    fireEvent.change(await screen.findByLabelText(/Escribe el código/), { target: { value: "ax-99999999" } });
    fireEvent.click(screen.getByRole("button", { name: "Verificar código" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No encontramos");
    fireEvent.change(screen.getByLabelText(/Escribe el código/), { target: { value: "ax-12345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Verificar código" }));
    expect(await screen.findByText(/Código válido/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "5 estrellas" }));
    fireEvent.change(screen.getByLabelText("Tu reseña"), { target: { value: "Llegó rápido y funciona perfecto." } });
    fireEvent.click(screen.getByRole("button", { name: "Publicar reseña" }));
    await waitFor(() => expect(screen.getAllByText(/Llegó rápido y funciona perfecto/).length).toBeGreaterThan(0));
    expect(screen.getAllByText("Compra verificada").length).toBeGreaterThan(0);
    expect(screen.getAllByText("María P.").length).toBeGreaterThan(0);
  });
});
