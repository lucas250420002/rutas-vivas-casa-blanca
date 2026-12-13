import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  LockKeyhole,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { categoryLabel, localeByLanguage, type AppTranslations, type Language } from "@/lib/i18n";
import { categories, type Category } from "@/lib/rutas";
import type { SessionUser } from "@/lib/auth";
import {
  calendarEventDraftSchema,
  localCalendarEventStore,
  type CalendarEvent,
} from "@/lib/events-storage";

interface EventCalendarProps {
  session: SessionUser | null;
  t: AppTranslations;
  lang: Language;
}

function dateToKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function dateFromKey(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, 12);
}

function getErrorMessage(error: unknown, t: AppTranslations): string {
  const code = error instanceof Error ? error.message : "";
  if (code === "calendar-admin-required") return t.calendarAdminOnly;
  return t.calendarStorageError;
}

export function EventCalendar({ session, t, lang }: EventCalendarProps) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [attendingIds, setAttendingIds] = useState<string[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [error, setError] = useState("");

  const isAdmin = session?.role === "Admin Municipal";
  const selectedDateKey = dateToKey(selectedDate);
  const eventsForSelectedDate = useMemo(
    () =>
      events
        .filter((event) => event.date === selectedDateKey)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [events, selectedDateKey],
  );
  const eventDates = useMemo(() => events.map((event) => dateFromKey(event.date)), [events]);
  const formattedSelectedDate = new Intl.DateTimeFormat(localeByLanguage[lang], {
    dateStyle: "long",
    timeZone: "America/Santiago",
  }).format(selectedDate);

  useEffect(() => {
    if (!session) return;
    try {
      const savedEvents = localCalendarEventStore.getEvents();
      setEvents(savedEvents);
      setAttendingIds(localCalendarEventStore.getAttendance(session.id));
      const today = dateToKey(new Date());
      const firstUpcoming = savedEvents
        .filter((event) => event.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))[0];
      if (firstUpcoming) setSelectedDate(dateFromKey(firstUpcoming.date));
      setError("");
    } catch (loadError) {
      console.error("Could not load calendar data.", loadError);
      setError(t.calendarStorageError);
    }
  }, [session, t.calendarStorageError]);

  function handleAttendance(eventId: string) {
    if (!session) return;
    try {
      setAttendingIds(localCalendarEventStore.toggleAttendance(eventId, session.id));
      setError("");
    } catch (attendanceError) {
      console.error("Could not update calendar attendance.", attendanceError);
      setError(getErrorMessage(attendanceError, t));
    }
  }

  function openCreateDialog() {
    setEditingEvent(null);
    setError("");
    setIsDialogOpen(true);
  }

  function openEditDialog(event: CalendarEvent) {
    setEditingEvent(event);
    setError("");
    setIsDialogOpen(true);
  }

  function handleSaveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAdmin) return;

    const formData = new FormData(event.currentTarget);
    const draft = calendarEventDraftSchema.safeParse({
      title: formData.get("title"),
      date: formData.get("date"),
      time: formData.get("time"),
      location: formData.get("location"),
      category: formData.get("category"),
      description: formData.get("description"),
    });
    if (!draft.success) {
      setError(t.calendarValidationError);
      return;
    }

    const nextEvent: CalendarEvent = {
      ...draft.data,
      id: editingEvent?.id ?? `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...(session?.id ? { author: session.id } : {}),
    };

    try {
      setEvents(localCalendarEventStore.saveEvent(nextEvent, session?.role ?? ""));
      setSelectedDate(dateFromKey(nextEvent.date));
      setIsDialogOpen(false);
      setEditingEvent(null);
      setError("");
    } catch (saveError) {
      console.error("Could not save calendar event.", saveError);
      setError(getErrorMessage(saveError, t));
    }
  }

  function handleDeleteEvent(event: CalendarEvent) {
    if (!isAdmin || !window.confirm(t.confirmDeleteEvent)) return;
    try {
      setEvents(localCalendarEventStore.deleteEvent(event.id, session?.role ?? ""));
      setError("");
    } catch (deleteError) {
      console.error("Could not delete calendar event.", deleteError);
      setError(getErrorMessage(deleteError, t));
    }
  }

  if (!session) {
    return (
      <section className="mb-6 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-card via-card to-primary/5 shadow-sm">
        <div className="flex flex-col items-center gap-4 p-6 text-center sm:p-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <LockKeyhole size={27} aria-hidden="true" />
          </div>
          <div className="max-w-xl space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              {t.calendarLockedTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{t.calendarLockedDesc}</p>
          </div>
          <Button asChild className="gap-2">
            <Link to="/cuenta">
              <CalendarIcon size={16} aria-hidden="true" />
              {t.goToAccount}
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      className="mb-6 rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-6"
      aria-labelledby="event-calendar-title"
    >
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CalendarIcon size={20} aria-hidden="true" />
          </div>
          <div>
            <h2
              id="event-calendar-title"
              className="text-lg font-bold tracking-tight text-foreground"
            >
              {t.calendarTitle}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.calendarDescription}</p>
          </div>
        </div>
        {isAdmin && (
          <Button onClick={openCreateDialog} className="gap-2 self-start sm:self-auto">
            <Plus size={16} aria-hidden="true" />
            {t.newEvent}
          </Button>
        )}
      </header>

      {error && (
        <p
          className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            if (date) setSelectedDate(date);
          }}
          modifiers={{ hasEvent: eventDates }}
          modifiersClassNames={{
            hasEvent:
              "relative after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-amber-500",
          }}
          aria-label={t.calendarTitle}
          className="mx-auto w-full max-w-sm"
        />

        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t.eventsForDate}
              </p>
              <h3 className="mt-1 text-base font-semibold text-foreground">
                {formattedSelectedDate}
              </h3>
            </div>
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              {eventsForSelectedDate.length} {t.eventsCount}
            </span>
          </div>

          {eventsForSelectedDate.length === 0 ? (
            <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-border p-5 text-center">
              <Sparkles size={20} className="mb-2 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">{t.noEventsOnDate}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {eventsForSelectedDate.map((event) => {
                const isAttending = attendingIds.includes(event.id);
                return (
                  <li
                    key={event.id}
                    className="rounded-xl border border-border/70 bg-background p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="mb-2 inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          {categoryLabel(event.category, t)}
                        </span>
                        <h4 className="font-semibold leading-snug text-foreground">
                          {event.title}
                        </h4>
                      </div>
                      {isAdmin && (
                        <div className="flex shrink-0 gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`${t.editEvent}: ${event.title}`}
                            onClick={() => openEditDialog(event)}
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`${t.deleteEvent}: ${event.title}`}
                            onClick={() => handleDeleteEvent(event)}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {event.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} aria-hidden="true" />
                        {event.time}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} aria-hidden="true" />
                        {event.location}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant={isAttending ? "secondary" : "outline"}
                      className="mt-4"
                      onClick={() => handleAttendance(event.id)}
                    >
                      {isAttending && <CheckCircle2 size={16} aria-hidden="true" />}
                      {isAttending ? t.attending : t.notAttending}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <Dialog
        open={isAdmin && isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) {
            setEditingEvent(null);
            setError("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEvent ? t.editEvent : t.newEvent}</DialogTitle>
            <DialogDescription>{t.eventFormDescription}</DialogDescription>
          </DialogHeader>
          <form className="notice-form space-y-3" onSubmit={(event) => void handleSaveEvent(event)}>
            <label className="form-field">
              {t.eventTitleLabel}
              <input
                name="title"
                required
                minLength={3}
                maxLength={120}
                defaultValue={editingEvent?.title}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.eventDateLabel}
              <input
                name="date"
                type="date"
                required
                defaultValue={editingEvent?.date}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.eventTimeLabel}
              <input
                name="time"
                required
                maxLength={60}
                defaultValue={editingEvent?.time}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.eventLocationLabel}
              <input
                name="location"
                required
                minLength={3}
                maxLength={160}
                defaultValue={editingEvent?.location}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.eventCategoryLabel}
              <select
                name="category"
                required
                defaultValue={editingEvent?.category ?? "Noticias"}
                className="h-10"
              >
                {categories
                  .filter((category) => category !== "Todos")
                  .map((category) => (
                    <option key={category} value={category}>
                      {categoryLabel(category, t)}
                    </option>
                  ))}
              </select>
            </label>
            <label className="form-field">
              {t.eventDescLabel}
              <textarea
                name="description"
                required
                minLength={10}
                maxLength={1000}
                defaultValue={editingEvent?.description}
                rows={4}
              />
            </label>
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full">
              {t.saveEvent}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
