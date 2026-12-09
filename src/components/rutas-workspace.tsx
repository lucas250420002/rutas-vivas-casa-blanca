import { ClientOnly, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { createContext, useContext, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MapPin, Search, Compass, Sun, Moon, Cloud, UserRound, Plus, ShieldCheck, Newspaper, Map, X, LoaderCircle, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CategoryIcon } from "@/components/category-icon";
import { PublishDialog, ModerationDrawer } from "@/components/demo-panels";
import { categories, categoryTone, filterNotices, initialNotices, moderateNotice, submitNotice, updateNotice, type Notice, type Role } from "@/lib/rutas";

const CasablancaMap = lazy(() => import("@/components/casablanca-map"));
function NewsCard({ notice, selected, onLocate, onRead }: { notice: Notice; selected: boolean; onLocate: (notice: Notice) => void; onRead: (notice: Notice) => void }) {
  return <article className={`news-card ${selected ? "selected" : ""}`}>
    <div className="photo-wrap"><img className="news-photo" src={notice.image} alt={notice.establishment} loading="lazy" /></div>
    <div className="news-body">
      <div className="news-meta"><span className={`category-label tone-${categoryTone[notice.category]}`}><CategoryIcon category={notice.category} size={14} />{notice.category}</span><time>{notice.date}</time></div>
      <h2>{notice.title}</h2><p className="news-summary">{notice.summary}</p>
      <div className="establishment"><MapPin size={16} className={`shrink-0 tone-${categoryTone[notice.category]}`} /><span>{notice.establishment}</span></div>
      <div className="card-footer"><Button variant="outline" onClick={() => onRead(notice)}>Leer más</Button><Button onClick={() => onLocate(notice)}><Map size={16} />Ver en el mapa</Button></div>
    </div>
  </article>;
}

function useWorkspaceState() {
  const [notices, setNotices] = useState(initialNotices);
  const [category, setCategory] = useState<(typeof categories)[number]>("Todos");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role>("Visitante");
  const [selectedId, setSelectedId] = useState<string>();
  const view = useRouterState({ select: state => state.location.pathname === "/mapa" ? "map" : state.location.pathname === "/cuenta" ? "account" : "feed" });
  const navigate = useNavigate();
  const [publishOpen, setPublishOpen] = useState(false);
  const [moderationOpen, setModerationOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(4);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const filtered = useMemo(() => filterNotices(notices, category, search), [notices, category, search]);
  const selected = filtered.find(n => n.id === selectedId);
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 3500);
    return () => clearTimeout(timer);
  }, [feedback]);
  function locate(notice: Notice) { setSelectedId(notice.id); void navigate({ to: "/mapa" }); }
  function resetFeed() { setVisibleCount(4); setLoading(false); setSelectedId(undefined); feedRef.current?.scrollTo({ top: 0 }); }

  const [timeString, setTimeString] = useState("");
  const [weather, setWeather] = useState({ temp: 21, condition: "Despejado", humidity: 58, wind: 12 });

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(now.toLocaleTimeString("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=-33.3167&longitude=-71.4&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=America/Santiago");
        const data = await res.json();
        if (data && data.current) {
          const code = data.current.weather_code;
          let cond = "Despejado";
          if (code >= 1 && code <= 3) cond = "Parcial / Nublado";
          else if (code >= 51 && code <= 67) cond = "Lluvioso";
          else if (code >= 45 && code <= 48) cond = "Neblina";
          
          setWeather({
            temp: Math.round(data.current.temperature_2m),
            condition: cond,
            humidity: data.current.relative_humidity_2m,
            wind: Math.round(data.current.wind_speed_10m)
          });
        }
      } catch {
        // keep fallback
      }
    };
    fetchWeather();
    const interval = setInterval(fetchWeather, 600000);
    return () => clearInterval(interval);
  }, []);

  return { notices, setNotices, category, setCategory, search, setSearch, role, setRole, selectedId, setSelectedId, view, publishOpen, setPublishOpen, moderationOpen, setModerationOpen, visibleCount, setVisibleCount, loading, setLoading, feedback, setFeedback, feedRef, sentinelRef, filtered, selected, locate, resetFeed, timeString, weather };
}

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);
export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("Workspace views require RutasWorkspace");
  return workspace;
}

export function RutasWorkspace({ children }: { children: ReactNode }) {
  const workspace = useWorkspaceState();
  const { role, publishOpen, setPublishOpen, moderationOpen, setModerationOpen, search, setSearch, category, setCategory, resetFeed, view, notices, setNotices, feedback, setFeedback, timeString, weather } = workspace;
  const currentHourNum = parseInt(new Date().toLocaleString("en-US", { timeZone: "America/Santiago", hour: "numeric", hour12: false }), 10) || new Date().getHours();
  const isNight = currentHourNum < 6 || currentHourNum >= 20;
  const [searchOpen, setSearchOpen] = useState(false);
  return <WorkspaceContext.Provider value={workspace}><div className="app-shell">
    <header className="app-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Rutas Vivas Casablanca · Noticias"><div className="brand-mark"><Compass size={22} /></div><div><div className="brand-name">Rutas Vivas</div><div className="brand-place">Casablanca</div></div></Link>
        <div className="header-actions">
          <button 
            type="button"
            className="weather-badge cursor-pointer hover:opacity-80 transition-opacity flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/80 text-secondary-foreground text-xs font-medium" 
            title="El clima y la hora en tiempo real en Casablanca" 
            aria-label="El clima y la hora en tiempo real en Casablanca"
            onClick={() => setFeedback(`🕒 Hora actual: ${timeString} | ${weather.condition.includes("Nublado") || weather.condition.includes("Parcial") || weather.condition.includes("Neblina") ? "☁️" : isNight ? "🌙" : "🌤️"} Clima: ${weather.temp}°C · ${isNight && weather.condition === "Despejado" ? "Despejado (Noche)" : weather.condition} · Viento ${weather.wind} km/h · Humedad ${weather.humidity}%`)}
          >
            {weather.condition.includes("Nublado") || weather.condition.includes("Parcial") || weather.condition.includes("Neblina") ? (
              <Cloud size={15} className="text-slate-400 shrink-0" />
            ) : isNight ? (
              <Moon size={15} className="text-slate-400 shrink-0" />
            ) : (
              <Sun size={15} className="text-amber-500 shrink-0" />
            )}
            <span className="flex items-center gap-1">
              <span>{weather.temp}°C</span>
              <span className="text-muted-foreground">·</span>
              <span>{timeString || "Cargando..."}</span>
            </span>
          </button>
          <Button variant="outline" size="icon" className="header-search" title={searchOpen ? "Cerrar búsqueda" : "Buscar"} aria-label={searchOpen ? "Cerrar búsqueda" : "Buscar"} aria-expanded={searchOpen} onClick={() => setSearchOpen(open => !open)}>{searchOpen ? <X size={18} /> : <Search size={18} />}</Button>
        </div>
      </div>
      {searchOpen && <div className="search-row"><div className="search-field"><Search className="search-icon" size={16} /><input autoFocus aria-label="Buscar en Casablanca" placeholder="Buscar noticias, lugares y experiencias…" value={search} onChange={e => { setSearch(e.target.value); resetFeed(); }} />{search && <Button variant="ghost" size="icon" className="absolute right-1 top-1 h-8 w-8" aria-label="Limpiar búsqueda" onClick={() => { setSearch(""); resetFeed(); }}><X /></Button>}</div></div>}
      <div className="filter-bar"><nav className="category-nav" aria-label="Categorías">{categories.map(c => <Button key={c} variant={category === c ? "default" : "outline"} className="category-chip" aria-pressed={category === c} onClick={() => { setCategory(c); resetFeed(); }}>{c === "Todos" ? "Todo" : c}</Button>)}</nav></div>
    </header>
    <nav className="view-nav" aria-label="Vista principal">
      <Button asChild variant="ghost" className={`view-tab ${view === "feed" ? "active" : ""}`}><Link to="/" aria-current={view === "feed" ? "page" : undefined}><Newspaper />Noticias</Link></Button>
      <Button asChild variant="ghost" className={`view-tab ${view === "map" ? "active" : ""}`}><Link to="/mapa" aria-current={view === "map" ? "page" : undefined}><Map />Mapa Interactivo</Link></Button>
      <Button asChild variant="ghost" className={`view-tab ${view === "account" ? "active" : ""}`}><Link to="/cuenta" aria-current={view === "account" ? "page" : undefined}><UserRound />Mi Cuenta</Link></Button>
    </nav>
    <main className="workspace">{children}</main>
    <PublishDialog open={publishOpen && role === "Prestador Local"} onOpenChange={setPublishOpen} onSubmit={notice => setNotices(current => submitNotice(current, notice, role))} />
    <ModerationDrawer open={moderationOpen && role === "Admin Municipal"} onOpenChange={setModerationOpen} notices={notices} onModerate={(id, status) => { setNotices(current => moderateNotice(current, id, status, role)); setFeedback(status === "Publicado" ? "Aviso aprobado y publicado." : "Aviso ocultado de la comuna."); }} onUpdate={updated => { setNotices(current => updateNotice(current, updated, role)); setFeedback("Establecimiento actualizado correctamente."); }} />
    {feedback && <div role="status" className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] bg-primary text-primary-foreground py-3 px-5 rounded-md shadow-lg text-xs flex items-center gap-2 max-w-[90%]"><Check size={15} />{feedback}</div>}
  </div></WorkspaceContext.Provider>;
}


export function FeedView() {
  const { feedRef, category, filtered, visibleCount, setVisibleCount, selectedId, locate, search, setSearch, setCategory, resetFeed, sentinelRef, loading, setLoading } = useWorkspace();
  const [reading, setReading] = useState<Notice>();
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || visibleCount >= filtered.length) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        observer.disconnect();
        setLoading(true);
        timer = setTimeout(() => { setVisibleCount(count => count + 6); setLoading(false); }, 50);
      }
    }, { root: feedRef.current, rootMargin: "300px" });
    observer.observe(sentinel);
    return () => { observer.disconnect(); if (timer) clearTimeout(timer); };
  }, [filtered.length, visibleCount, category, search, feedRef, sentinelRef, setVisibleCount, setLoading]);
  return (
      <section ref={feedRef} className="feed-panel" aria-label="Feed de Noticias">
        <h1 className="sr-only">Noticias de Rutas Vivas Casablanca</h1>
        {filtered.slice(0, visibleCount).map(n => <NewsCard key={n.id} notice={n} selected={n.id === selectedId} onLocate={locate} onRead={setReading} />)}
        {filtered.length === 0 && <div className="py-14 text-center"><Search size={29} className="text-muted-foreground mx-auto mb-4" /><h2 className="font-semibold text-sm">No encontramos publicaciones</h2><p className="text-xs text-muted-foreground mt-2 mb-4">Prueba con otro lugar o categoría.</p><Button variant="outline" size="sm" onClick={() => { setSearch(""); setCategory("Todos"); resetFeed(); }}>Ver todas</Button></div>}
        <div ref={sentinelRef} className="text-center text-[10px] text-muted-foreground py-3 min-h-10">{loading ? <span className="flex gap-2 items-center justify-center"><LoaderCircle size={14} className="animate-spin" />Más historias del valle…</span> : visibleCount >= filtered.length && filtered.length > 0 ? "Estás al día con nuestra comuna." : ""}</div>
        <p className="text-[9px] text-muted-foreground text-center py-3">Contenido de demostración · Fotografías de Unsplash</p>
        <Dialog open={Boolean(reading)} onOpenChange={open => { if (!open) setReading(undefined); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl p-6 space-y-5">
          <DialogHeader className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <span>{reading?.category}</span>
              <span>·</span>
              <span>{reading?.establishment}</span>
            </div>
            <DialogTitle className="text-xl font-bold leading-snug">{reading?.title}</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">{reading?.date}</DialogDescription>
          </DialogHeader>
          {reading && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-xl border border-border shadow-sm">
                <img className="w-full h-[280px] object-cover" src={reading.image} alt={reading.establishment} />
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-foreground/90">{reading.summary}</p>
              <div className="bg-secondary/50 rounded-lg p-4 space-y-2.5 text-xs sm:text-sm border border-border/60">
                <div className="flex items-start gap-2.5">
                  <MapPin size={18} className="text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-foreground">Dirección</strong>
                    <span className="text-muted-foreground">{reading.address}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 pt-1">
                  <Clock size={18} className="text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-foreground">Horario / Disponibilidad</strong>
                    <span className="text-muted-foreground">{reading.schedule}</span>
                  </div>
                </div>
              </div>
              <div className="pt-2">
                <Button className="w-full h-11 font-semibold text-sm shadow-md" onClick={() => { locate(reading); setReading(undefined); }}>
                  <Map className="mr-2" size={16} />Ver ubicación exacta en el mapa
                </Button>
              </div>
            </div>
          )}
        </DialogContent></Dialog>
      </section>
  );
}

export function AccountView() {
  const { role, setRole, setPublishOpen, setModerationOpen, notices } = useWorkspace();
  return <section className="account-panel" aria-label="Mi Cuenta">
    <UserRound className="text-primary" size={32} /><h1>Mi Cuenta</h1><p className="account-demo-label">Cuenta de demostración · Esta sesión</p>
    <label className="form-field">Rol de demostración<select aria-label="Rol de demostración" value={role} onChange={e => { setRole(e.target.value as Role); setPublishOpen(false); setModerationOpen(false); }}><option>Visitante</option><option>Prestador Local</option><option>Admin Municipal</option></select></label>
    <div className="account-summary"><span>Avisos publicados</span><strong>{notices.filter(n => n.status === "Publicado").length}</strong></div>
    {role === "Prestador Local" && <Button onClick={() => setPublishOpen(true)}><Plus />Publicar aviso</Button>}
    {role === "Admin Municipal" && <Button onClick={() => setModerationOpen(true)}><ShieldCheck />Moderar avisos</Button>}
  </section>;
}

export function MapView() {
  const { filtered, selected, locate, setSelectedId, view } = useWorkspace();
  return (
      <section className="map-panel" aria-label="Mapa Interactivo">
        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-sm text-muted-foreground">Cargando Casablanca…</div>}><Suspense fallback={<div className="h-full flex items-center justify-center text-sm text-muted-foreground">Cargando Casablanca…</div>}><CasablancaMap notices={filtered} selected={selected} onSelect={locate} onClose={() => setSelectedId(undefined)} visible={view === "map"} /></Suspense></ClientOnly>
      </section>
  );
}
