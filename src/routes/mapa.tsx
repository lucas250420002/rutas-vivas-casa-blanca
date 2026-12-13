import { createFileRoute } from "@tanstack/react-router";
import { MapView } from "@/components/rutas-workspace";

export const Route = createFileRoute("/mapa")({
  head: () => ({
    meta: [
      { title: "Mapa de lugares · Rutas Vivas Casablanca" },
      {
        name: "description",
        content:
          "Encuentra viñas, mercados, gastronomía y servicios en el mapa interactivo de Casablanca, Chile.",
      },
      { property: "og:title", content: "Mapa de lugares · Rutas Vivas Casablanca" },
      {
        property: "og:description",
        content: "Explora los lugares del valle de Casablanca y consulta direcciones y horarios.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MapView,
});
