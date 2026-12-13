import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    base: "/rutas-vivas-casablanca/",
  },
  tanstackStart: {
    server: { entry: "server" },
  },
});
