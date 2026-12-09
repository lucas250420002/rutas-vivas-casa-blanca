import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  base: '/rutas-vivas-casablanca/',
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro: {
    preset: 'static',
  },
});
