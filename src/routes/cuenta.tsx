import { createFileRoute } from "@tanstack/react-router";
import { AccountView } from "@/components/rutas-workspace";

export const Route = createFileRoute("/cuenta")({
  head: () => ({ meta: [
    { title: "Mi Cuenta · Rutas Vivas Casablanca" },
    { name: "description", content: "Cuenta de demostración de Rutas Vivas Casablanca: publicación de avisos y moderación municipal durante esta sesión." },
    { property: "og:title", content: "Mi Cuenta · Rutas Vivas Casablanca" },
    { property: "og:description", content: "Consulta los roles de demostración para publicar y moderar avisos de Casablanca." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AccountView,
});
