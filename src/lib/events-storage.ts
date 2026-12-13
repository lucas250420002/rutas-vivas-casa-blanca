import { z } from "zod";
import type { Category } from "./rutas";

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: Category;
  description: string;
  author?: string;
}

export interface CalendarEventStore {
  getEvents(): CalendarEvent[];
  saveEvent(event: CalendarEvent, role: string): CalendarEvent[];
  deleteEvent(id: string, role: string): CalendarEvent[];
  getAttendance(userId?: string): string[];
  toggleAttendance(eventId: string, userId?: string): string[];
}

const EVENTS_STORAGE_KEY = "rutas_vivas_casablanca_calendar_events";
const ATTENDANCE_STORAGE_KEY = "rutas_vivas_casablanca_event_attendance";

const eventSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(3).max(120),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }),
  time: z.string().trim().min(1).max(60),
  location: z.string().trim().min(3).max(160),
  category: z.enum(["Noticias", "Mercados", "Viñas", "Gastronomía", "Servicios"]),
  description: z.string().trim().min(10).max(1000),
  author: z.string().optional(),
});

export const calendarEventDraftSchema = eventSchema.omit({ id: true, author: true });

function normalizeEvent(event: z.infer<typeof eventSchema>): CalendarEvent {
  const { author, ...fields } = event;
  return { ...fields, ...(author !== undefined ? { author } : {}) };
}

function dayOffset(offset: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export const initialCalendarEvents: CalendarEvent[] = [
  {
    id: "evt-vendimia",
    title: "Encuentro de vendimia y vinos del valle",
    date: dayOffset(12),
    time: "11:00–18:00",
    location: "Plaza de Armas, Casablanca",
    category: "Viñas",
    description:
      "Muestra de productores del valle, degustaciones y música local. Actividad referencial; confirma fecha y acceso con la organización.",
    author: "agenda-municipal",
  },
  {
    id: "evt-tapihue",
    title: "Feria de emprendimientos de Tapihue",
    date: dayOffset(19),
    time: "10:00–16:00",
    location: "Sector Tapihue, Casablanca",
    category: "Mercados",
    description:
      "Feria de productos locales, artesanía y gastronomía familiar. Actividad referencial sujeta a confirmación.",
    author: "agenda-municipal",
  },
  {
    id: "evt-patrimonio",
    title: "Ruta patrimonial por el centro de Casablanca",
    date: dayOffset(26),
    time: "10:30–13:00",
    location: "Punto de encuentro: Plaza de Armas",
    category: "Noticias",
    description:
      "Recorrido guiado por espacios patrimoniales y relatos de la comuna. Actividad referencial sujeta a confirmación.",
    author: "agenda-municipal",
  },
  {
    id: "evt-sabores",
    title: "Taller de cocina con productos del valle",
    date: dayOffset(33),
    time: "12:00–15:00",
    location: "Centro de Casablanca",
    category: "Gastronomía",
    description:
      "Encuentro demostrativo de cocina local con ingredientes de temporada. Actividad referencial sujeta a confirmación.",
    author: "agenda-municipal",
  },
];

function readEvents(): CalendarEvent[] {
  if (typeof window === "undefined") return [...initialCalendarEvents];

  const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
  if (raw === null) {
    window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(initialCalendarEvents));
    return [...initialCalendarEvents];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.error("Saved calendar events are not valid JSON.", error);
    throw new Error("calendar-storage-invalid");
  }

  const result = z.array(eventSchema).safeParse(parsed);
  if (!result.success) {
    console.error("Saved calendar events do not match the event schema.", result.error);
    throw new Error("calendar-storage-invalid");
  }
  return result.data.map(normalizeEvent);
}

function writeEvents(events: CalendarEvent[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
  } catch (error) {
    console.error("Could not save calendar events locally.", error);
    throw new Error("calendar-storage-unavailable");
  }
}

export function getStoredCalendarEvents(): CalendarEvent[] {
  return readEvents();
}

export function saveCalendarEvent(event: CalendarEvent, role: string): CalendarEvent[] {
  if (role !== "Admin Municipal") throw new Error("calendar-admin-required");
  const validated = normalizeEvent(eventSchema.parse(event));
  const current = readEvents();
  const exists = current.some((item) => item.id === validated.id);
  const updated = exists
    ? current.map((item) => (item.id === validated.id ? validated : item))
    : [validated, ...current];
  writeEvents(updated);
  return updated;
}

export function deleteCalendarEvent(id: string, role: string): CalendarEvent[] {
  if (role !== "Admin Municipal") throw new Error("calendar-admin-required");
  const current = readEvents();
  const updated = current.filter((event) => event.id !== id);
  writeEvents(updated);
  return updated;
}

export function getAttendingEventIds(userId?: string): string[] {
  if (typeof window === "undefined" || !userId) return [];
  const raw = window.localStorage.getItem(`${ATTENDANCE_STORAGE_KEY}_${userId}`);
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((id) => typeof id === "string") ? parsed : [];
  } catch (error) {
    console.error("Saved calendar attendance is not valid JSON.", error);
    return [];
  }
}

export function toggleEventAttendance(eventId: string, userId?: string): string[] {
  if (typeof window === "undefined" || !userId) throw new Error("calendar-session-required");
  const current = getAttendingEventIds(userId);
  const updated = current.includes(eventId)
    ? current.filter((id) => id !== eventId)
    : [...current, eventId];
  try {
    window.localStorage.setItem(`${ATTENDANCE_STORAGE_KEY}_${userId}`, JSON.stringify(updated));
  } catch (error) {
    console.error("Could not save calendar attendance locally.", error);
    throw new Error("calendar-storage-unavailable");
  }
  return updated;
}

export const localCalendarEventStore: CalendarEventStore = {
  getEvents: getStoredCalendarEvents,
  saveEvent: saveCalendarEvent,
  deleteEvent: deleteCalendarEvent,
  getAttendance: getAttendingEventIds,
  toggleAttendance: toggleEventAttendance,
};
