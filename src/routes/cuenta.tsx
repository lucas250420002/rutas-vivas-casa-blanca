import { createFileRoute } from "@tanstack/react-router";
import { AccountView } from "@/components/rutas-workspace";

export const Route = createFileRoute("/cuenta")({
  head: () => ({
    meta: [
      { title: "Mi Cuenta · Rutas Vivas Casablanca" },
      {
        name: "description",
        content:
          "Acceso operativo de Rutas Vivas Casablanca: publicación de avisos para prestadores y moderación municipal.",
      },
      { property: "og:title", content: "Mi Cuenta · Rutas Vivas Casablanca" },
      {
        property: "og:description",
        content: "Inicia sesión como prestador o administrador municipal para gestionar avisos de Casablanca.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountView,
});
