import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches the dedicated Samsung catalog at /samsung", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/samsung").at(-1)?.routeId).toBe("/samsung");
  });
  it("matches the dedicated Xiaomi catalog at /xiaomi", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/xiaomi").at(-1)?.routeId).toBe("/xiaomi");
  });
  it("matches the dedicated Android catalog at /android", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/android").at(-1)?.routeId).toBe("/android");
  });
  it("matches the account page at /cuenta", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/cuenta").at(-1)?.routeId).toBe("/cuenta");
  });
  it("matches the dedicated headphones catalog at /audifonos", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/audifonos").at(-1)?.routeId).toBe("/audifonos");
  });
  it("matches the dedicated console catalog at /consolas", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/consolas").at(-1)?.routeId).toBe("/consolas");
  });
  it("matches the dedicated tablet catalog at /tablets", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/tablets").at(-1)?.routeId).toBe("/tablets");
  });
  it("matches the customer reviews page at /resenas", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/resenas").at(-1)?.routeId).toBe("/resenas");
  });
  it("matches the dedicated smartwatch catalog at /relojes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/relojes").at(-1)?.routeId).toBe("/relojes");
  });
  it("matches the dedicated iPhone catalog at /iphones", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/iphones").at(-1)?.routeId).toBe("/iphones");
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
