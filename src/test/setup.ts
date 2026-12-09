import "@testing-library/jest-dom/vitest";

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// Las pruebas rápidas no usan internet: Supabase se reemplaza por una versión en memoria (src/test/fake-supabase.ts).
import { beforeEach, vi } from "vitest";
vi.mock("@/lib/supabase", async importOriginal => {
  const actual = await importOriginal<typeof import("@/lib/supabase")>();
  const { fake } = await import("./fake-supabase");
  return { ...actual, supabase: fake };
});
beforeEach(async () => { (await import("./fake-supabase")).fake.reset(); });
