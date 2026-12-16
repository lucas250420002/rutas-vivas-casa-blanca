import { ClientOnly, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  createContext,
  useContext,
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  MapPin,
  Search,
  Compass,
  Sun,
  Moon,
  Cloud,
  UserRound,
  LogOut,
  Plus,
  ShieldCheck,
  Newspaper,
  Map,
  CalendarDays,
  ChevronDown,
  Menu,
  X,
  LoaderCircle,
  Check,
  Clock,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CategoryIcon } from "@/components/category-icon";
import { NoticeGallery } from "@/components/notice-gallery";
import { EventCalendar } from "@/components/event-calendar";
import { EditNoticeDialog, PublishDialog, ModerationDrawer } from "@/components/demo-panels";
import {
  addSupabaseNotice,
  deleteSupabaseNotice,
  fetchSupabaseNotices,
  updateSupabaseNotice,
  updateSupabaseNoticeStatus,
} from "@/lib/supabase";
import {
  restoreSession,
  signInAccount,
  signOutAccount,
  signUpAccount,
  signInAsDemoRole,
  type SessionUser,
} from "@/lib/auth";
import {
  getAllProviderApplications,
  getMyProviderApplications,
  providerApplicationDraftSchema,
  reviewProviderApplication,
  submitProviderApplication,
  type ProviderApplication,
} from "@/lib/provider-applications";
import {
  categories,
  categoryTone,
  filterNotices,
  getNoticeImages,
  initialNotices,
  moderateNotice,
  submitNotice,
  updateNotice,
  deleteNotice,
  type Notice,
  type Role,
} from "@/lib/rutas";
import {
  categoryLabel,
  localeByLanguage,
  localizeNotice,
  type AppTranslations,
  type Language,
  translations,
} from "@/lib/i18n";
import {
  LANGUAGE_STORAGE_KEY,
  loadLocalLanguage,
  loadLocalNotices,
  NOTICE_STORAGE_KEY,
  parseStoredNotices,
  saveLocalLanguage,
  saveLocalNotices,
} from "@/lib/notice-storage";

const CasablancaMap = lazy(() => import("@/components/casablanca-map"));
type WeatherCondition = "clear" | "cloudy" | "rainy" | "foggy";

function NewsCard({
  notice,
  selected,
  onLocate,
  onRead,
  t,
}: {
  notice: Notice;
  selected: boolean;
  onLocate: (notice: Notice) => void;
  onRead: (notice: Notice) => void;
  t: AppTranslations;
}) {
  return (
    <article className={`news-card ${selected ? "selected" : ""}`}>
      <NoticeGallery
        images={getNoticeImages(notice)}
        alt={notice.establishment}
        previousLabel={t.previousImage}
        nextLabel={t.nextImage}
        className="photo-wrap"
        imageClassName="news-photo"
      />
      <div className="news-body">
        <div className="news-meta">
          <span className={`category-label tone-${categoryTone[notice.category]}`}>
            <CategoryIcon category={notice.category} size={14} />
            {categoryLabel(notice.category, t)}
          </span>
          <time>{notice.date}</time>
        </div>
        <h2>{notice.title}</h2>
        <p className="news-summary">{notice.summary}</p>
        <div className="establishment">
          <MapPin size={16} className={`shrink-0 tone-${categoryTone[notice.category]}`} />
          <span>{notice.establishment}</span>
        </div>
        <div className="card-footer">
          <Button variant="outline" onClick={() => onRead(notice)}>
            {t.leerMas}
          </Button>
          <Button onClick={() => onLocate(notice)}>
            <Map size={16} />
            {t.verEnMapa}
          </Button>
        </div>
      </div>
    </article>
  );
}

function useWorkspaceState() {
  const [notices, setNotices] = useState(initialNotices);
  const [category, setCategory] = useState<(typeof categories)[number]>("Todos");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role>("Visitante");
  const [session, setSession] = useState<SessionUser | null>(null);
  const [lang, setLang] = useState<Language>("es");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("rutas-vivas:theme");
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
      } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setTheme("dark");
      }
    } catch (error) {
      console.error("Could not load the saved theme.", error);
    }
  }, []);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);
  const t = translations[lang];
  const [storageReady, setStorageReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const view = useRouterState({
    select: (state) =>
      state.location.pathname === "/mapa"
        ? "map"
        : state.location.pathname === "/cuenta"
          ? "account"
          : state.location.pathname === "/eventos"
            ? "calendar"
            : "feed",
  });
  const navigate = useNavigate();
  const [publishOpen, setPublishOpen] = useState(false);
  const [moderationOpen, setModerationOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(4);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const localizedNotices = useMemo(
    () => notices.map((notice) => localizeNotice(notice, lang)),
    [notices, lang],
  );
  const filtered = useMemo(
    () => filterNotices(localizedNotices, category, search),
    [localizedNotices, category, search],
  );
  const selected = filtered.find((n) => n.id === selectedId);
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 3500);
    return () => clearTimeout(timer);
  }, [feedback]);
  function locate(notice: Notice) {
    setSelectedId(notice.id);
    void navigate({ to: "/mapa" });
  }
  function resetFeed() {
    setVisibleCount(4);
    setLoading(false);
    setSelectedId(undefined);
    feedRef.current?.scrollTo({ top: 0 });
  }

  const [timeString, setTimeString] = useState("");
  const [weather, setWeather] = useState<{
    temp: number;
    condition: WeatherCondition;
    humidity: number;
    wind: number;
  }>({ temp: 21, condition: "clear", humidity: 58, wind: 12 });

  const [showNav, setShowNav] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    async function initSupabase() {
      const local = loadLocalNotices();
      const remote = await fetchSupabaseNotices(local);
      setNotices(remote);
    }
    void initSupabase();
    setLang(loadLocalLanguage());
    void restoreSession()
      .then((current) => {
        setSession(current);
        setRole(current?.role ?? "Visitante");
      })
      .catch((error: unknown) => {
        console.error("Could not restore the Supabase session.", error);
        setSession(null);
        setRole("Visitante");
      });
    setStorageReady(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === NOTICE_STORAGE_KEY) {
        setNotices(parseStoredNotices(event.newValue) ?? initialNotices);
      }
      if (
        event.key === LANGUAGE_STORAGE_KEY &&
        (event.newValue === "es" ||
          event.newValue === "en" ||
          event.newValue === "fr" ||
          event.newValue === "pt")
      ) {
        setLang(event.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);

    const handleScroll = (event: Event) => {
      const currentScrollY =
        event.target instanceof HTMLElement ? event.target.scrollTop : window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 50) {
        setShowNav(false);
      } else {
        setShowNav(true);
      }
      lastScrollY.current = currentScrollY;
    };

    document.addEventListener("scroll", handleScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  useEffect(() => {
    setShowNav(true);
    lastScrollY.current = 0;
  }, [view]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      saveLocalNotices(notices);
    } catch (error) {
      console.error("Could not save notices locally.", error);
      setFeedback(t.storageError);
    }
  }, [notices, storageReady, t.storageError]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      saveLocalLanguage(lang);
    } catch (error) {
      console.error("Could not save the selected language locally.", error);
    }
  }, [lang, storageReady]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString(localeByLanguage[lang], {
          timeZone: "America/Santiago",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [lang]);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=-33.3167&longitude=-71.4&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=America/Santiago",
        );
        if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);
        const data = await res.json();
        if (data && data.current) {
          const code = data.current.weather_code;
          let condition: WeatherCondition = "clear";
          if (code >= 1 && code <= 3) condition = "cloudy";
          else if (code >= 51 && code <= 67) condition = "rainy";
          else if (code >= 45 && code <= 48) condition = "foggy";

          setWeather({
            temp: Math.round(data.current.temperature_2m),
            condition,
            humidity: data.current.relative_humidity_2m,
            wind: Math.round(data.current.wind_speed_10m),
          });
        }
      } catch (error) {
        console.error("Unable to load current Casablanca weather.", error);
      }
    };
    fetchWeather();
    const interval = setInterval(fetchWeather, 600000);
    return () => clearInterval(interval);
  }, []);

  return {
    notices,
    setNotices,
    category,
    setCategory,
    search,
    setSearch,
    role,
    setRole,
    session,
    setSession,
    lang,
    setLang,
    t,
    selectedId,
    setSelectedId,
    view,
    publishOpen,
    setPublishOpen,
    moderationOpen,
    setModerationOpen,
    visibleCount,
    setVisibleCount,
    loading,
    setLoading,
    feedback,
    setFeedback,
    feedRef,
    sentinelRef,
    filtered,
    selected,
    locate,
    resetFeed,
    timeString,
    weather,
    theme,
    setTheme,
    showNav,
  };
}

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);
function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("Workspace views require RutasWorkspace");
  return workspace;
}

export function RutasWorkspace({ children }: { children: ReactNode }) {
  const workspace = useWorkspaceState();
  const {
    role,
    session,
    publishOpen,
    setPublishOpen,
    moderationOpen,
    setModerationOpen,
    search,
    setSearch,
    category,
    setCategory,
    resetFeed,
    view,
    notices,
    setNotices,
    feedback,
    setFeedback,
    timeString,
    weather,
    lang,
    setLang,
    theme,
    setTheme,
    showNav,
    t,
  } = workspace;
  const currentHourNum =
    parseInt(
      new Date().toLocaleString("en-US", {
        timeZone: "America/Santiago",
        hour: "numeric",
        hour12: false,
      }),
      10,
    ) || new Date().getHours();
  const isNight = currentHourNum < 6 || currentHourNum >= 20;
  const weatherCondition =
    weather.condition === "clear"
      ? t.clearWeather
      : weather.condition === "cloudy"
        ? t.cloudyWeather
        : weather.condition === "rainy"
          ? t.rainyWeather
          : t.foggyWeather;
  const [searchOpen, setSearchOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const calendarPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!calendarOpen) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !calendarPopoverRef.current?.contains(event.target)) {
        setCalendarOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setCalendarOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [calendarOpen]);

  useEffect(() => {
    document.documentElement.lang = lang;
    const pageTitle =
      view === "account"
        ? t.accountTitle
        : view === "map"
          ? t.mapLabel
          : view === "calendar"
            ? t.calendarTitle
            : t.noticias;
    document.title = `${pageTitle} · ${t.brandName} ${t.brandPlace}`;
  }, [lang, t, view]);

  return (
    <WorkspaceContext.Provider value={workspace}>
      <div className="app-shell">
        <header className="app-header">
          <div className="header-inner">
            <Link
              to="/"
              className="brand"
              aria-label={`${t.brandName} · ${t.brandPlace} · ${t.noticias}`}
            >
              <div className="brand-mark overflow-hidden shadow-sm relative">
                <img
                  src={`${import.meta.env.BASE_URL}logo.png`}
                  alt="Logo de Rutas Vivas Casablanca"
                  className="brand-logo"
                />
              </div>
              <div>
                <div className="brand-name">{t.brandName}</div>
                <div className="brand-place">{t.brandPlace}</div>
              </div>
            </Link>
            <div className="header-actions">
              <div className="calendar-popover-root" ref={calendarPopoverRef}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 shadow-xs"
                  aria-label={calendarOpen ? t.cerrar : t.calendarTitle}
                  aria-expanded={calendarOpen}
                  aria-haspopup="dialog"
                  title={calendarOpen ? t.cerrar : t.calendarTitle}
                  onClick={() => setCalendarOpen((open) => !open)}
                >
                  {calendarOpen ? <X size={16} /> : <CalendarDays size={16} />}
                  <span className="hidden sm:inline">{t.calendar}</span>
                </Button>
                {calendarOpen && (
                  <div
                    id="event-calendar-popover"
                    className="calendar-popover"
                    role="dialog"
                    aria-label={t.calendarTitle}
                  >
                    <EventCalendar session={session} t={t} lang={lang} />
                  </div>
                )}
              </div>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                aria-label={t.language}
                className="h-9 px-2.5 py-1 text-xs font-semibold rounded-md bg-secondary text-secondary-foreground border border-border cursor-pointer hover:bg-secondary/80 transition-colors"
              >
                <option value="es">🇪🇸 ES</option>
                <option value="en">🇬🇧 EN</option>
                <option value="fr">🇫🇷 FR</option>
                <option value="pt">🇧🇷 PT</option>
              </select>
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-full border-border bg-secondary/85 text-secondary-foreground hover:bg-secondary transition-transform hover:scale-105 cursor-pointer shadow-xs"
                title={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                onClick={() => {
                  const next = theme === "dark" ? "light" : "dark";
                  setTheme(next);
                  localStorage.setItem("rutas-vivas:theme", next);
                  if (next === "dark") {
                    document.documentElement.classList.add("dark");
                  } else {
                    document.documentElement.classList.remove("dark");
                  }
                }}
              >
                {theme === "dark" ? (
                  <Sun size={17} className="text-amber-400" />
                ) : (
                  <Moon size={17} className="text-slate-700 dark:text-slate-200" />
                )}
              </Button>
              <button
                type="button"
                className="weather-badge cursor-pointer hover:opacity-80 transition-opacity flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/80 text-secondary-foreground text-xs font-medium"
                title={t.weatherTime}
                aria-label={t.weatherTime}
                onClick={() =>
                  setFeedback(
                    `🕒 ${t.weatherDetails}: ${timeString} · ${weatherCondition} · ${weather.temp}°C · ${t.wind}: ${weather.wind} km/h · ${t.humidity}: ${weather.humidity}%`,
                  )
                }
              >
                {weather.condition !== "clear" ? (
                  <Cloud size={15} className="text-slate-400 shrink-0" />
                ) : isNight ? (
                  <Moon size={15} className="text-slate-400 shrink-0" />
                ) : (
                  <Sun size={15} className="text-amber-500 shrink-0" />
                )}
                <span className="flex items-center gap-1">
                  <span>{weather.temp}°C</span>
                  <span className="text-muted-foreground">·</span>
                  <span>{timeString || t.loading}</span>
                </span>
              </button>
              <Button
                variant="outline"
                size="icon"
                className="header-search"
                title={searchOpen ? t.cerrar : t.buscar}
                aria-label={searchOpen ? t.cerrar : t.buscar}
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((open) => !open)}
              >
                {searchOpen ? <X size={18} /> : <Search size={18} />}
              </Button>
            </div>
          </div>
          {searchOpen && (
            <div className="search-row">
              <div className="search-field">
                <Search className="search-icon" size={16} />
                <input
                  autoFocus
                  aria-label={t.placeholderBuscar}
                  placeholder={t.placeholderBuscar}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    resetFeed();
                  }}
                />
                {search && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1 h-8 w-8"
                    aria-label={t.limpiarBusqueda}
                    onClick={() => {
                      setSearch("");
                      resetFeed();
                    }}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </div>
          )}
          <div className="filter-bar">
            <nav className="category-nav" aria-label={t.categorias}>
              {categories.map((c) => {
                return (
                  <Button
                    key={c}
                    variant={category === c ? "default" : "outline"}
                    className="category-chip"
                    aria-pressed={category === c}
                    onClick={() => {
                      setCategory(c);
                      resetFeed();
                    }}
                  >
                    {categoryLabel(c, t)}
                  </Button>
                );
              })}
            </nav>
          </div>
        </header>
        <nav className={`view-nav ${!showNav ? "hidden-nav" : ""}`} aria-label={t.mainNavigation}>
          <Button asChild variant="ghost" className={`view-tab ${view === "feed" ? "active" : ""}`}>
            <Link to="/" aria-current={view === "feed" ? "page" : undefined}>
              <Newspaper />
              {t.noticias}
            </Link>
          </Button>
          <Button asChild variant="ghost" className={`view-tab ${view === "map" ? "active" : ""}`}>
            <Link to="/mapa" aria-current={view === "map" ? "page" : undefined}>
              <Map />
              {t.mapa}
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className={`view-tab ${view === "account" ? "active" : ""}`}
          >
            <Link to="/cuenta" aria-current={view === "account" ? "page" : undefined}>
              <UserRound />
              {t.cuenta}
            </Link>
          </Button>
        </nav>
        <main className="workspace">{children}</main>
        <PublishDialog
          open={publishOpen && role === "Prestador Local"}
          onOpenChange={setPublishOpen}
          onSubmit={(notice) => {
            const next = submitNotice(notices, notice, role, session?.id);
            setNotices(next);
            const created = next[0];
            if (created) void addSupabaseNotice(created);
          }}
          t={t}
        />
        <ModerationDrawer
          open={moderationOpen && role === "Admin Municipal"}
          onOpenChange={setModerationOpen}
          notices={notices}
          onModerate={(id, status) => {
            setNotices((current) => moderateNotice(current, id, status, role));
            void updateSupabaseNoticeStatus(id, status);
            setFeedback(status === "Publicado" ? t.approvedFeedback : t.hiddenFeedback);
          }}
          onUpdate={(updated) => {
            const next = updateNotice(notices, updated, role, session?.id);
            setNotices(next);
            void updateSupabaseNotice(updated);
            setFeedback(t.updatedFeedback);
          }}
          t={t}
          lang={lang}
        />
        {feedback && (
          <div
            role="status"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] bg-primary text-primary-foreground py-3 px-5 rounded-md shadow-lg text-xs flex items-center gap-2 max-w-[90%]"
          >
            <Check size={15} />
            {feedback}
          </div>
        )}
      </div>
    </WorkspaceContext.Provider>
  );
}

export function FeedView() {
  const {
    feedRef,
    category,
    filtered,
    visibleCount,
    setVisibleCount,
    selectedId,
    locate,
    search,
    setSearch,
    setCategory,
    resetFeed,
    sentinelRef,
    loading,
    setLoading,
    t,
  } = useWorkspace();
  const [reading, setReading] = useState<Notice>();
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || visibleCount >= filtered.length) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          setLoading(true);
          timer = setTimeout(() => {
            setVisibleCount((count) => count + 6);
            setLoading(false);
          }, 50);
        }
      },
      { root: feedRef.current, rootMargin: "300px" },
    );
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [
    filtered.length,
    visibleCount,
    category,
    search,
    feedRef,
    sentinelRef,
    setVisibleCount,
    setLoading,
  ]);
  return (
    <section ref={feedRef} className="feed-panel" aria-label={t.feedLabel}>
      <h1 className="sr-only">{t.feedTitle}</h1>
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-amber-500/10 border border-primary/20 p-5 sm:p-6 shadow-sm backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
              <Sparkles size={14} />
              {t.portalBadge}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              {t.portalHeadline}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">{t.portalDescription}</p>
          </div>
          <div className="flex items-center gap-2 self-stretch sm:self-center">
            <Button asChild size="sm" className="gap-1.5 shadow-md flex-1 sm:flex-initial">
              <Link to="/mapa">
                <Map size={16} />
                {t.verEnMapa}
              </Link>
            </Button>
          </div>
        </div>
      </div>
      {filtered.slice(0, visibleCount).map((n) => (
        <NewsCard
          key={n.id}
          notice={n}
          selected={n.id === selectedId}
          onLocate={locate}
          onRead={setReading}
          t={t}
        />
      ))}
      {filtered.length === 0 && (
        <div className="py-14 text-center">
          <Search size={29} className="text-muted-foreground mx-auto mb-4" />
          <h2 className="font-semibold text-sm">{t.emptyTitle}</h2>
          <p className="text-xs text-muted-foreground mt-2 mb-4">{t.emptyDescription}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setCategory("Todos");
              resetFeed();
            }}
          >
            {t.seeAll}
          </Button>
        </div>
      )}
      <div
        ref={sentinelRef}
        className="text-center text-[10px] text-muted-foreground py-3 min-h-10"
      >
        {loading ? (
          <span className="flex gap-2 items-center justify-center">
            <LoaderCircle size={14} className="animate-spin" />
            {t.loadingMore}
          </span>
        ) : visibleCount >= filtered.length && filtered.length > 0 ? (
          t.allCaughtUp
        ) : (
          ""
        )}
      </div>
      <p className="text-[9px] text-muted-foreground text-center py-3">{t.demoDisclaimer}</p>
      <Dialog
        open={Boolean(reading)}
        onOpenChange={(open) => {
          if (!open) setReading(undefined);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl p-6 space-y-5">
          <DialogHeader className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <span>{reading ? categoryLabel(reading.category, t) : null}</span>
              <span>·</span>
              <span>{reading?.establishment}</span>
            </div>
            <DialogTitle className="text-xl font-bold leading-snug">{reading?.title}</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {reading?.date}
            </DialogDescription>
          </DialogHeader>
          {reading && (
            <div className="space-y-4">
              <NoticeGallery
                images={getNoticeImages(reading)}
                alt={reading.establishment}
                previousLabel={t.previousImage}
                nextLabel={t.nextImage}
                className="reading-gallery overflow-hidden rounded-xl border border-border shadow-sm"
                imageClassName="w-full h-[280px] object-cover"
              />
              <p className="text-sm sm:text-base leading-relaxed text-foreground/90">
                {reading.summary}
              </p>
              <div className="bg-secondary/50 rounded-lg p-4 space-y-2.5 text-xs sm:text-sm border border-border/60">
                <div className="flex items-start gap-2.5">
                  <MapPin size={18} className="text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-foreground">{t.address}</strong>
                    <span className="text-muted-foreground">{reading.address}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 pt-1">
                  <Clock size={18} className="text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-foreground">{t.schedule}</strong>
                    <span className="text-muted-foreground">{reading.schedule}</span>
                  </div>
                </div>
              </div>
              <div className="pt-2">
                <Button
                  className="w-full h-11 font-semibold text-sm shadow-md"
                  onClick={() => {
                    locate(reading);
                    setReading(undefined);
                  }}
                >
                  <Map className="mr-2" size={16} />
                  {t.exactMapLocation}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function EventCalendarView() {
  const { feedRef, session, t, lang } = useWorkspace();
  return (
    <section ref={feedRef} className="feed-panel event-calendar-page" aria-label={t.calendarTitle}>
      <EventCalendar session={session} t={t} lang={lang} />
    </section>
  );
}

function authErrorMessage(error: unknown, t: AppTranslations) {
  const code = error instanceof Error ? error.message : "";
  if (code === "invalid-email") return t.invalidEmail;
  if (code === "password-min") return t.passwordMin;
  if (code === "invalid-credentials") return t.invalidCredentials;
  if (code === "account-exists") return t.accountExists;
  if (code === "email-confirmation-required") return t.emailConfirmationRequired;
  if (code === "auth-unavailable") return t.authUnavailable;
  if (
    code === "profile-not-found" ||
    code === "invalid-profile-role" ||
    code === "rbac-not-configured"
  ) {
    return t.rbacSetupRequired;
  }
  return t.sessionError;
}

function ProviderVerificationSection({
  session,
  isAdmin,
  t,
  setFeedback,
}: {
  session: SessionUser;
  isAdmin: boolean;
  t: AppTranslations;
  setFeedback: (message: string) => void;
}) {
  const [applications, setApplications] = useState<ProviderApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [formBusy, setFormBusy] = useState(false);
  const [reviewingId, setReviewingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const load = isAdmin ? getAllProviderApplications() : getMyProviderApplications(session.id);
    void load
      .then((items) => {
        if (active) setApplications(items);
      })
      .catch((loadError: unknown) => {
        console.error("Could not load provider accreditation requests.", loadError);
        if (active) setError(t.applicationError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, session.id, t.applicationError]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = providerApplicationDraftSchema.safeParse({
      nombreLocal: values.get("nombreLocal"),
      rutPatente: values.get("rutPatente"),
      direccion: values.get("direccion"),
      categoria: values.get("categoria"),
      telefono: values.get("telefono"),
    });
    if (!parsed.success) {
      setError(t.applicationValidationError);
      return;
    }

    setFormBusy(true);
    setError("");
    try {
      const application = await submitProviderApplication(session.id, parsed.data);
      setApplications((current) => [application, ...current]);
      form.reset();
      setFeedback(t.applicationSubmitted);
    } catch (submitError) {
      console.error("Could not submit provider accreditation request.", submitError);
      setError(t.applicationError);
    } finally {
      setFormBusy(false);
    }
  }

  async function handleReview(application: ProviderApplication, approve: boolean) {
    setReviewingId(application.id);
    setError("");
    try {
      await reviewProviderApplication(application.id, approve);
      const estado = approve ? "aprobada" : "rechazada";
      setApplications((current) =>
        current.map((item) => (item.id === application.id ? { ...item, estado } : item)),
      );
      setFeedback(t.applicationReviewSuccess);
    } catch (reviewError) {
      console.error("Could not review provider accreditation request.", reviewError);
      setError(t.applicationReviewError);
    } finally {
      setReviewingId("");
    }
  }

  const hasPendingApplication = applications.some((item) => item.estado === "pendiente");
  const statusLabel = (application: ProviderApplication) => {
    if (application.estado === "aprobada") return t.applicationApproved;
    if (application.estado === "rechazada") return t.applicationRejected;
    return t.applicationPending;
  };

  return (
    <section className="profile-section">
      <div className="profile-section-heading">
        <div>
          <h2>{isAdmin ? t.applicationsTitle : t.applicationSection}</h2>
          {!isAdmin && <p>{t.applicationDescription}</p>}
        </div>
        <ShieldCheck size={20} aria-hidden="true" />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t.applicationLoading}</p>
      ) : (
        <>
          {error && (
            <p className="text-sm text-destructive mb-3" role="alert">
              {error}
            </p>
          )}
          {!isAdmin && !hasPendingApplication && (
            <form className="notice-form space-y-3" onSubmit={(event) => void handleSubmit(event)}>
              <label className="form-field">
                {t.applicationName}
                <input name="nombreLocal" required minLength={3} maxLength={100} className="h-10" />
              </label>
              <label className="form-field">
                {t.applicationRutPatente}
                <input name="rutPatente" maxLength={40} className="h-10" />
              </label>
              <label className="form-field">
                {t.applicationAddress}
                <input name="direccion" required minLength={5} maxLength={180} className="h-10" />
              </label>
              <label className="form-field">
                {t.applicationCategory}
                <select name="categoria" required defaultValue="" className="h-10">
                  <option value="" disabled>
                    {t.applicationCategory}
                  </option>
                  <option value="Mercados">{t.mercados}</option>
                  <option value="Viñas">{t.vinas}</option>
                  <option value="Gastronomía">{t.gastronomia}</option>
                  <option value="Servicios">{t.servicios}</option>
                </select>
              </label>
              <label className="form-field">
                {t.applicationPhone}
                <input
                  name="telefono"
                  type="tel"
                  required
                  minLength={8}
                  maxLength={25}
                  autoComplete="tel"
                  className="h-10"
                />
              </label>
              <Button type="submit" disabled={formBusy} className="w-full sm:w-auto">
                {formBusy ? t.authBusy : t.applicationSubmit}
              </Button>
            </form>
          )}

          {!isAdmin && hasPendingApplication && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
              {t.applicationPending}
            </p>
          )}

          {(isAdmin || applications.length > 0) && (
            <div className="space-y-3 mt-4">
              {applications.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  {t.noApplications}
                </p>
              ) : (
                applications.map((application) => (
                  <article
                    key={application.id}
                    className="rounded-xl border border-border/60 bg-secondary/30 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold">{application.nombreLocal}</h3>
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">
                        {statusLabel(application)}
                      </span>
                    </div>
                    <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-muted-foreground">{t.applicationCategory}</dt>
                        <dd>{application.categoria}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">{t.applicationAddress}</dt>
                        <dd>{application.direccion}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">{t.applicationPhone}</dt>
                        <dd>{application.telefono}</dd>
                      </div>
                      {application.rutPatente && (
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            {t.applicationRutPatente}
                          </dt>
                          <dd>{application.rutPatente}</dd>
                        </div>
                      )}
                    </dl>
                    {isAdmin && application.estado === "pendiente" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          disabled={reviewingId === application.id}
                          onClick={() => void handleReview(application, true)}
                        >
                          {t.approve}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={reviewingId === application.id}
                          onClick={() => void handleReview(application, false)}
                        >
                          {t.reject}
                        </Button>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function AccountView() {
  const {
    role,
    setRole,
    session,
    setSession,
    setPublishOpen,
    setModerationOpen,
    notices,
    setNotices,
    t,
    lang,
    setFeedback,
  } = useWorkspace();
  const [editingNotice, setEditingNotice] = useState<Notice>();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const publishedCount = notices.filter((n) => n.status === "Publicado").length;
  const pendingCount = notices.filter((n) => n.status === "Pendiente").length;
  const roleLabel =
    role === "Visitante" ? t.roleGuest : role === "Prestador Local" ? t.roleProvider : t.roleAdmin;
  const profileNotices =
    role === "Prestador Local"
      ? notices.filter((notice) => notice.author === session?.id)
      : notices;

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "");
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirmPassword") ?? "");
    if (mode === "register" && password !== confirm) {
      setAuthError(t.passwordMismatch);
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    try {
      const next =
        mode === "register"
          ? await signUpAccount(username, password)
          : await signInAccount(username, password);
      setSession(next);
      setRole(next.role);
      setPublishOpen(false);
      setModerationOpen(false);
      setFeedback(
        mode === "register" ? "Cuenta de usuario creada con éxito" : "Sesión iniciada con éxito",
      );
    } catch (error) {
      console.error("Could not authenticate.", error);
      setAuthError(authErrorMessage(error, t));
    } finally {
      setAuthBusy(false);
    }
  }

  function handleDemoLogin(role: Role) {
    const next = signInAsDemoRole(role);
    setSession(next);
    setRole(next.role);
    setPublishOpen(false);
    setModerationOpen(false);
    setFeedback(`Acceso rápido como ${role}`);
  }

  async function handleSignOut() {
    setAuthBusy(true);
    try {
      await signOutAccount();
      setSession(null);
      setRole("Visitante");
      setPublishOpen(false);
      setModerationOpen(false);
      setFeedback(t.signedOut);
    } catch (error) {
      console.error("Could not sign out from Supabase.", error);
      setFeedback(authErrorMessage(error, t));
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <section className="account-panel" aria-label={t.cuenta}>
      <div className="account-content">
        <header className="profile-header">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm shrink-0">
              <UserRound size={28} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {t.accountTitle}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">{t.accountSubtitle}</p>
            </div>
          </div>
          <div className="profile-current-role">
            <ShieldCheck size={16} />
            <span>{roleLabel}</span>
          </div>
        </header>

        <div className="grid gap-6">
          <section className="profile-section">
            <div className="profile-section-heading">
              <div>
                <h2>{t.roleSection}</h2>
                <p>{t.roleDescription}</p>
              </div>
              <ShieldCheck size={20} aria-hidden="true" />
            </div>
            {!session ? (
              <form className="notice-form space-y-3" onSubmit={(event) => void handleAuth(event)}>
                <p className="text-xs text-muted-foreground">
                  Ingresa con tu nombre de usuario (sin necesidad de correo) para probar las
                  funciones rápidamente.
                </p>
                <label className="form-field">
                  Nombre de usuario
                  <input
                    name="username"
                    type="text"
                    required
                    placeholder="ej. prestador_local"
                    className="h-10 px-3 rounded-md border border-input bg-background text-foreground"
                  />
                </label>
                <label className="form-field">
                  Contraseña
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={4}
                    maxLength={128}
                    placeholder="••••••••"
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    className="h-10 px-3 rounded-md border border-input bg-background text-foreground"
                  />
                </label>
                {mode === "register" && (
                  <label className="form-field">
                    Confirmar contraseña
                    <input
                      name="confirmPassword"
                      type="password"
                      required
                      minLength={4}
                      maxLength={128}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="h-10 px-3 rounded-md border border-input bg-background text-foreground"
                    />
                  </label>
                )}
                {authError && (
                  <p className="text-xs text-destructive" role="alert">
                    {authError}
                  </p>
                )}
                <Button type="submit" disabled={authBusy} className="w-full h-11">
                  {authBusy
                    ? t.authBusy
                    : mode === "register"
                      ? "Crear cuenta de usuario"
                      : "Entrar con usuario"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setMode(mode === "register" ? "login" : "register");
                    setAuthError("");
                  }}
                >
                  {mode === "register"
                    ? "¿Ya tienes usuario? Inicia sesión"
                    : "¿Nuevo usuario? Crear cuenta"}
                </Button>

                <div className="pt-3 border-t border-border mt-3 space-y-2">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider text-center">
                    ⚡ Acceso Rápido para Demostración
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDemoLogin("Visitante")}
                      className="text-xs"
                    >
                      👤 Turista
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDemoLogin("Prestador Local")}
                      className="text-xs"
                    >
                      🏢 Prestador
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDemoLogin("Admin Municipal")}
                      className="text-xs"
                    >
                      🏛️ Admin
                    </Button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl border border-border/60 bg-secondary/30 p-4">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t.currentAccount}
                  </p>
                  <p className="font-semibold text-sm mt-1">{session.email}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t.operationalAccount} · {roleLabel}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="gap-2"
                  disabled={authBusy}
                  onClick={() => void handleSignOut()}
                >
                  <LogOut size={16} />
                  {t.signOut}
                </Button>
              </div>
            )}
          </section>

          {session && (role === "Visitante" || role === "Admin Municipal") && (
            <ProviderVerificationSection
              session={session}
              isAdmin={role === "Admin Municipal"}
              t={t}
              setFeedback={setFeedback}
            />
          )}

          <section className="profile-section">
            <div className="profile-section-heading">
              <div>
                <h2>{t.statsTitle}</h2>
                <p>
                  {t.actionsFor} {roleLabel}
                </p>
              </div>
            </div>
            <div className="profile-stats">
              <div className="profile-stat">
                <span className="profile-stat-icon">
                  <Newspaper size={20} />
                </span>
                <span className="profile-stat-copy">
                  <span>{t.publicNotices}</span>
                  <strong>{publishedCount}</strong>
                </span>
              </div>
              <div className="profile-stat pending">
                <span className="profile-stat-icon">
                  <Clock size={20} />
                </span>
                <span className="profile-stat-copy">
                  <span>{t.pendingNotices}</span>
                  <strong>{pendingCount}</strong>
                </span>
              </div>
            </div>
          </section>

          {(role === "Prestador Local" || role === "Admin Municipal") && (
            <section className="profile-section profile-actions-section">
              <div className="profile-section-heading">
                <div>
                  <h2>
                    {t.actionsFor} {roleLabel}
                  </h2>
                  <p>{role === "Prestador Local" ? t.providerDescription : t.adminDescription}</p>
                </div>
              </div>
              {role === "Prestador Local" ? (
                <Button
                  onClick={() => setPublishOpen(true)}
                  className="gap-2 h-11 px-5 font-semibold"
                >
                  <Plus size={18} /> {t.publishNew}
                </Button>
              ) : (
                <Button
                  onClick={() => setModerationOpen(true)}
                  variant="secondary"
                  className="gap-2 h-11 px-5 font-semibold"
                >
                  <ShieldCheck size={18} /> {t.moderationPanel} ({pendingCount})
                </Button>
              )}
            </section>
          )}

          {role !== "Visitante" && (
            <section className="profile-section">
              <div className="profile-section-heading">
                <div>
                  <h2>{role === "Prestador Local" ? t.myPublications : t.allPublications}</h2>
                  <p>{role === "Prestador Local" ? t.providerDescription : t.adminDescription}</p>
                </div>
              </div>
              <div className="space-y-3 mt-4">
                {profileNotices.length === 0 && (
                  <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    {t.noMyPublications}
                  </p>
                )}
                {profileNotices.map((n) => {
                  const localized = localizeNotice(n, lang);
                  const statusLabel =
                    n.status === "Pendiente"
                      ? t.statusPending
                      : n.status === "Publicado"
                        ? t.statusPublished
                        : t.statusHidden;
                  return (
                    <div
                      key={n.id}
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border/60 bg-secondary/30"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${n.status === "Publicado" ? "bg-emerald-500/10 text-emerald-600" : n.status === "Pendiente" ? "bg-amber-500/10 text-amber-600" : "bg-slate-500/10 text-slate-600"}`}
                          >
                            {statusLabel}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {categoryLabel(n.category, t)}
                          </span>
                        </div>
                        <h3 className="font-semibold text-xs sm:text-sm text-foreground">
                          {localized.title}
                        </h3>
                        <p className="text-[10px] text-muted-foreground">
                          <strong>{localized.establishment}</strong> · {localized.address}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <Button variant="outline" size="sm" onClick={() => setEditingNotice(n)}>
                          {t.edit}
                        </Button>
                        {role === "Admin Municipal" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const nextStatus = n.status === "Oculto" ? "Publicado" : "Oculto";
                              setNotices((current) =>
                                moderateNotice(current, n.id, nextStatus, role),
                              );
                              void updateSupabaseNoticeStatus(
                                n.id,
                                nextStatus === "Publicado" ? "Publicado" : "Oculto",
                              );
                              setFeedback(
                                nextStatus === "Publicado" ? t.approvedFeedback : t.hiddenFeedback,
                              );
                            }}
                          >
                            {n.status === "Oculto" ? t.approve : t.hide}
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            setNotices((current) => deleteNotice(current, n.id, role, session?.id));
                            void deleteSupabaseNotice(n.id);
                            setFeedback(t.deletedFeedback);
                          }}
                        >
                          {t.delete}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <EditNoticeDialog
            notice={editingNotice}
            open={Boolean(editingNotice)}
            onOpenChange={(open) => {
              if (!open) setEditingNotice(undefined);
            }}
            onSave={(updated) => {
              const next = updateNotice(notices, updated, role, session?.id);
              setNotices(next);
              void updateSupabaseNotice(updated);
              setFeedback(t.updatedFeedback);
            }}
            t={t}
            lang={lang}
          />
        </div>
      </div>
    </section>
  );
}

export function MapView() {
  const { filtered, selected, locate, setSelectedId, view, t } = useWorkspace();
  const [colorful, setColorful] = useState(false);
  return (
    <section className="map-panel" aria-label={t.mapLabel}>
      <ClientOnly
        fallback={
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            {t.mapLoading}
          </div>
        }
      >
        <Suspense
          fallback={
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              {t.mapLoading}
            </div>
          }
        >
          <CasablancaMap
            notices={filtered}
            selected={selected}
            onSelect={locate}
            onClose={() => setSelectedId(undefined)}
            visible={view === "map"}
            colorful={colorful}
            onToggleColors={() => setColorful((value) => !value)}
            t={t}
          />
        </Suspense>
      </ClientOnly>
    </section>
  );
}
