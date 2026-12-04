import { ClientOnly, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { createContext, useContext, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MapPin, Search, ArrowUpRight, Sprout, UserRound, Plus, ShieldCheck, Newspaper, Map, X, SlidersHorizontal, LoaderCircle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/category-icon";
import { PublishDialog, ModerationDrawer } from "@/components/demo-panels";
import { categories, categoryTone, filterNotices, initialNotices, moderateNotice, submitNotice, type Notice, type Role } from "@/lib/rutas";

const CasablancaMap = lazy(() => import("@/components/casablanca-map"));
function NewsCard({ notice, selected, onLocate }: { notice: Notice; selected: boolean; onLocate: (notice: Notice) => void }) {
  return <article className={`news-card ${selected ? "selected" : ""}`}>
    <div className="photo-wrap"><img className="news-photo" src={notice.image} alt={notice.establishment} loading="lazy" />{notice.featured && <span className="photo-label"><Sprout size={11} />DESTACADO DEL VALLE</span>}</div>
    <div className="news-body">
      <div className="news-meta"><span className={`category-label tone-${categoryTone[notice.category]}`}><CategoryIcon category={notice.category} size={13} />{notice.category}</span><time>{notice.date}</time></div>
      <h2>{notice.title}</h2><p className="news-summary">{notice.summary}</p>
      <div className="card-footer"><div className="establishment"><MapPin size={13} className="shrink-0" /><span>{notice.establishment}</span></div><Button variant="link" className="map-link" onClick={() => onLocate(notice)}>Ubicar en el mapa<ArrowUpRight size={13} /></Button></div>
    </div>
  </article>;
}

function useWorkspaceState() {
  const [notices, setNotices] = useState(initialNotices);
  const [category, setCategory] = useState<(typeof categories)[number]>("Todos");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role>("Visitante");
  const [selectedId, setSelectedId] = useState<string>();
  const view = useRouterState({ select: state => state.location.pathname === "/mapa" ? "map" : "feed" });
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

  return { notices, setNotices, category, setCategory, search, setSearch, role, setRole, selectedId, setSelectedId, view, publishOpen, setPublishOpen, moderationOpen, setModerationOpen, visibleCount, setVisibleCount, loading, setLoading, feedback, setFeedback, feedRef, sentinelRef, filtered, selected, locate, resetFeed };
}

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);
function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("Workspace views require RutasWorkspace");
  return workspace;
}

export function RutasWorkspace({ children }: { children: ReactNode }) {
  const workspace = useWorkspaceState();
  const { role, setRole, publishOpen, setPublishOpen, moderationOpen, setModerationOpen, search, setSearch, category, setCategory, resetFeed, view, notices, setNotices, feedback, setFeedback } = workspace;
  return <WorkspaceContext.Provider value={workspace}><div className="app-shell">
    <header className="app-header">
      <div className="brand"><div className="brand-mark"><MapPin size={44} strokeWidth={1.6} /></div><div><div className="brand-name">Rutas Vivas<span className="text-primary">.</span></div><div className="brand-place">CASABLANCA</div></div></div>
      <div className="header-context"><span className="live-dot" />Nuestra comuna, más conectada.</div>
      <div className="header-actions flex items-center gap-3">
        {role === "Prestador Local" && <Button size="sm" className="role-action" title="Publicar aviso" onClick={() => setPublishOpen(true)}><Plus /><span className="role-action-label">Publicar aviso</span></Button>}
        {role === "Admin Municipal" && <Button size="sm" className="role-action" title="Moderar avisos" onClick={() => setModerationOpen(true)}><ShieldCheck /><span className="role-action-label">Moderar avisos</span></Button>}
        <span className="role-demo-label text-[9px] text-muted-foreground font-medium">VISTA DEMO</span>
        <label className="role-control"><UserRound size={14} className="text-primary shrink-0" /><select aria-label="Rol de demostración" value={role} onChange={e => { setRole(e.target.value as Role); setPublishOpen(false); setModerationOpen(false); }}><option>Visitante</option><option>Prestador Local</option><option>Admin Municipal</option></select></label>
      </div>
    </header>
    <div className="filter-bar">
      <div className="search-field"><Search className="search-icon" size={16} /><input aria-label="Buscar en Casablanca" placeholder="Buscar noticias, lugares y experiencias…" value={search} onChange={e => { setSearch(e.target.value); resetFeed(); }} />{search && <Button variant="ghost" size="icon" className="absolute right-1 top-1 h-8 w-8" aria-label="Limpiar búsqueda" onClick={() => { setSearch(""); resetFeed(); }}><X /></Button>}</div>
      <nav className="category-nav" aria-label="Categorías">{categories.map(c => <Button key={c} variant={category === c ? "default" : "ghost"} className="category-chip" aria-pressed={category === c} onClick={() => { setCategory(c); resetFeed(); }}><CategoryIcon category={c} size={13} />{c}</Button>)}</nav>
    </div>
    <nav className="view-nav" aria-label="Vista principal">
      <Button asChild variant="ghost" className={`view-tab ${view === "feed" ? "active" : ""}`}><Link to="/" aria-current={view === "feed" ? "page" : undefined}><Newspaper />Feed de Noticias</Link></Button>
      <Button asChild variant="ghost" className={`view-tab ${view === "map" ? "active" : ""}`}><Link to="/mapa" aria-current={view === "map" ? "page" : undefined}><Map />Mapa Interactivo</Link></Button>
    </nav>
    <main className="workspace">{children}</main>
    <PublishDialog open={publishOpen && role === "Prestador Local"} onOpenChange={setPublishOpen} onSubmit={notice => setNotices(current => submitNotice(current, notice, role))} />
    <ModerationDrawer open={moderationOpen && role === "Admin Municipal"} onOpenChange={setModerationOpen} notices={notices} onModerate={(id, status) => { setNotices(current => moderateNotice(current, id, status, role)); setFeedback(status === "Publicado" ? "Aviso aprobado y publicado." : "Aviso ocultado de la comuna."); }} />
    {feedback && <div role="status" className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] bg-primary text-primary-foreground py-3 px-5 rounded-md shadow-lg text-xs flex items-center gap-2 max-w-[90%]"><Check size={15} />{feedback}</div>}
  </div></WorkspaceContext.Provider>;
}


export function FeedView() {
  const { feedRef, category, filtered, visibleCount, setVisibleCount, selectedId, locate, search, setSearch, setCategory, resetFeed, sentinelRef, loading, setLoading } = useWorkspace();
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || visibleCount >= filtered.length) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        observer.disconnect();
        setLoading(true);
        timer = setTimeout(() => { setVisibleCount(count => count + 4); setLoading(false); }, 500);
      }
    }, { root: feedRef.current, rootMargin: "200px" });
    observer.observe(sentinel);
    return () => { observer.disconnect(); if (timer) clearTimeout(timer); };
  }, [filtered.length, visibleCount, category, search, feedRef, sentinelRef, setVisibleCount, setLoading]);
  return (
      <section ref={feedRef} className="feed-panel" aria-label="Feed de Noticias">
        <div className="eyebrow"><Sprout size={13} />UN VALLE, MUCHAS HISTORIAS</div>
        <h1 className="feed-title">Lo que pasa, cerca de ti.</h1>
        <p className="feed-subtitle">Personas, sabores y lugares que dan vida a Casablanca.</p>
        <div className="feed-heading"><div className="flex items-center gap-2">{category === "Todos" ? "Descubre nuestra comuna" : category}<SlidersHorizontal size={12} className="text-muted-foreground" /></div><span>{filtered.length} publicaciones · Más recientes</span></div>
        {filtered.slice(0, visibleCount).map(n => <NewsCard key={n.id} notice={n} selected={n.id === selectedId} onLocate={locate} />)}
        {filtered.length === 0 && <div className="py-14 text-center"><Search size={29} className="text-muted-foreground mx-auto mb-4" /><h2 className="font-semibold text-sm">No encontramos publicaciones</h2><p className="text-xs text-muted-foreground mt-2 mb-4">Prueba con otro lugar o categoría.</p><Button variant="outline" size="sm" onClick={() => { setSearch(""); setCategory("Todos"); resetFeed(); }}>Ver todas</Button></div>}
        <div ref={sentinelRef} className="text-center text-[10px] text-muted-foreground py-3 min-h-10">{loading ? <span className="flex gap-2 items-center justify-center"><LoaderCircle size={14} className="animate-spin" />Más historias del valle…</span> : visibleCount >= filtered.length && filtered.length > 0 ? "Estás al día con nuestra comuna." : ""}</div>
        <p className="text-[9px] text-muted-foreground text-center py-3">Contenido de demostración · Fotografías de Unsplash</p>
      </section>
  );
}

export function MapView() {
  const { filtered, selected, locate, setSelectedId, view } = useWorkspace();
  return (
      <section className="map-panel" aria-label="Mapa Interactivo">
        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-sm text-muted-foreground">Cargando Casablanca…</div>}><Suspense fallback={<div className="h-full flex items-center justify-center text-sm text-muted-foreground">Cargando Casablanca…</div>}><CasablancaMap notices={filtered} selected={selected} onSelect={locate} onClose={() => setSelectedId(undefined)} visible={view === "map"} /></Suspense></ClientOnly>
      </section>
  );
}
