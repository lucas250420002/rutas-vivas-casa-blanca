import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  calendarEventDraftSchema,
  deleteCalendarEvent,
  getAttendingEventIds,
  getStoredCalendarEvents,
  initialCalendarEvents,
  saveCalendarEvent,
  toggleEventAttendance,
} from "@/lib/events-storage";

const adminRole = "Admin Municipal";

beforeEach(() => {
  localStorage.clear();
});

describe("calendar event persistence", () => {
  it("loads the sample Casablanca agenda and persists valid administrator edits", () => {
    const [sample] = getStoredCalendarEvents();
    if (!sample) throw new Error("Missing sample event");

    expect(sample.title).toContain("vendimia");
    const updated = saveCalendarEvent({ ...sample, title: "Encuentro actualizado" }, adminRole);

    expect(updated[0]?.title).toBe("Encuentro actualizado");
    expect(getStoredCalendarEvents()[0]?.title).toBe("Encuentro actualizado");
  });

  it("rejects malformed dates and prevents non-admin event changes", () => {
    const draft = calendarEventDraftSchema.safeParse({
      title: "Evento válido",
      date: "2026-02-30",
      time: "12:00",
      location: "Plaza de Casablanca",
      category: "Noticias",
      description: "Descripción válida del evento local.",
    });

    expect(draft.success).toBe(false);
    expect(() => saveCalendarEvent(initialCalendarEvents[0]!, "Visitante")).toThrow(
      "calendar-admin-required",
    );
    expect(() => deleteCalendarEvent(initialCalendarEvents[0]!.id, "Prestador Local")).toThrow(
      "calendar-admin-required",
    );
  });

  it("stores attendance separately for each authenticated account", () => {
    const eventId = initialCalendarEvents[0]?.id;
    if (!eventId) throw new Error("Missing sample event");

    expect(toggleEventAttendance(eventId, "tourist-1")).toEqual([eventId]);
    expect(getAttendingEventIds("tourist-1")).toEqual([eventId]);
    expect(getAttendingEventIds("tourist-2")).toEqual([]);
    expect(toggleEventAttendance(eventId, "tourist-1")).toEqual([]);
  });

  it("reports local storage failures instead of silently losing changes", () => {
    localStorage.setItem(
      "rutas_vivas_casablanca_calendar_events",
      JSON.stringify(initialCalendarEvents),
    );
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const sample = initialCalendarEvents[0];
    if (!sample) throw new Error("Missing sample event");

    expect(() => saveCalendarEvent({ ...sample, title: "Evento cambiado" }, adminRole)).toThrow(
      "calendar-storage-unavailable",
    );
    setItem.mockRestore();
  });
});
