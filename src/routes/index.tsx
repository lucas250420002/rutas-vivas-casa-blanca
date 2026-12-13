import { createFileRoute } from "@tanstack/react-router";
import { FeedView } from "@/components/rutas-workspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Noticias · Rutas Vivas Casablanca" },
      {
        name: "description",
        content:
          "Explora noticias locales, mercados, viñas, gastronomía y servicios en el mapa de Casablanca, Chile. Un valle, muchas historias.",
      },
      { property: "og:title", content: "Noticias · Rutas Vivas Casablanca" },
      {
        property: "og:description",
        content:
          "El punto de encuentro de nuestra comuna: noticias, sabores y lugares del valle de Casablanca.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FeedView,
});
