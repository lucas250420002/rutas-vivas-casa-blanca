import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventCalendar } from "@/components/event-calendar";
import { translations } from "@/lib/i18n";
import { initialCalendarEvents } from "@/lib/events-storage";
import type { SessionUser } from "@/lib/auth";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const translationsEs = translations.es;

function session(role: SessionUser["role"]): SessionUser {
  return { id: `test-${role}`, email: "test@example.com", role };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("event calendar role access", () => {
  it("hides event details and links anonymous visitors to the account page", () => {
    render(<EventCalendar session={null} t={translationsEs} lang="es" />);

    expect(screen.getByText(translationsEs.calendarLockedTitle)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: translationsEs.goToAccount })).toHaveAttribute(
      "href",
      "/cuenta",
    );
    expect(screen.queryByText(initialCalendarEvents[0]!.title)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: translationsEs.newEvent })).not.toBeInTheDocument();
  });

  it.each(["Visitante", "Prestador Local"] as const)(
    "shows the calendar in read-only mode for %s",
    async (role) => {
      render(<EventCalendar session={session(role)} t={translationsEs} lang="es" />);

      expect(await screen.findByText(translationsEs.calendarTitle)).toBeInTheDocument();
      expect(await screen.findByText(initialCalendarEvents[0]!.title)).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: translationsEs.newEvent }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /editar evento/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /eliminar evento/i })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: translationsEs.notAttending }));
      await waitFor(() => {
        expect(screen.getByRole("button", { name: translationsEs.attending })).toBeInTheDocument();
      });
    },
  );

  it("lets a municipal administrator create, edit, and confirm deletion of events", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<EventCalendar session={session("Admin Municipal")} t={translationsEs} lang="es" />);

    fireEvent.click(screen.getByRole("button", { name: translationsEs.newEvent }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(translationsEs.eventTitleLabel), {
      target: { value: "Taller de cocina local" },
    });
    fireEvent.change(within(dialog).getByLabelText(translationsEs.eventDateLabel), {
      target: { value: "2030-05-18" },
    });
    fireEvent.change(within(dialog).getByLabelText(translationsEs.eventTimeLabel), {
      target: { value: "12:00–15:00" },
    });
    fireEvent.change(within(dialog).getByLabelText(translationsEs.eventLocationLabel), {
      target: { value: "Centro de Casablanca" },
    });
    fireEvent.change(within(dialog).getByLabelText(translationsEs.eventDescLabel), {
      target: { value: "Taller demostrativo con productos locales de temporada." },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: translationsEs.saveEvent }));

    const newEvent = await screen.findByText("Taller de cocina local");
    expect(newEvent).toBeInTheDocument();
    expect(localStorage.getItem("rutas_vivas_casablanca_calendar_events")).toContain(
      "Taller de cocina local",
    );

    fireEvent.click(
      screen.getByRole("button", { name: `${translationsEs.editEvent}: Taller de cocina local` }),
    );
    const editDialog = await screen.findByRole("dialog");
    fireEvent.change(within(editDialog).getByLabelText(translationsEs.eventTitleLabel), {
      target: { value: "Taller actualizado" },
    });
    fireEvent.click(within(editDialog).getByRole("button", { name: translationsEs.saveEvent }));

    expect(await screen.findByText("Taller actualizado")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: `${translationsEs.deleteEvent}: Taller actualizado` }),
    );
    expect(window.confirm).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(screen.queryByText("Taller actualizado")).not.toBeInTheDocument();
    });
  });
});
