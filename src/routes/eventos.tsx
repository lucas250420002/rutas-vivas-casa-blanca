import { createFileRoute } from "@tanstack/react-router";
import { EventCalendarView } from "@/components/rutas-workspace";

export const Route = createFileRoute("/eventos")({
  head: () => ({
    meta: [
      { title: "Calendario de eventos · Rutas Vivas Casablanca" },
      {
        name: "description",
        content: "Consulta la agenda de eventos y actividades del Valle de Casablanca.",
      },
    ],
  }),
  component: EventCalendarView,
});
