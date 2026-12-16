import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("opens the map at /mapa as a different page from the feed", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const feed = router.matchRoutes("/").at(-1);
    const map = router.matchRoutes("/mapa").at(-1);
    expect(feed?.routeId).toBe("/");
    expect(map?.routeId).toBe("/mapa");
  });
  it("opens account controls at /cuenta", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/cuenta").at(-1)?.routeId).toBe("/cuenta");
  });
  it("opens the event calendar at /eventos", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/eventos").at(-1)?.routeId).toBe("/eventos");
  });
});
