import { useState, type FormEvent } from "react";
import { Check, EyeOff, Send, BarChart3, CircleCheck, Clock, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/category-icon";
import { categories, categoryImages, categoryTone, type Category, type Notice } from "@/lib/rutas";

export function PublishDialog({ open, onOpenChange, onSubmit }: { open: boolean; onOpenChange: (open: boolean) => void; onSubmit: (notice: Notice) => void }) {
  const [sent, setSent] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category")) as Category;
    onSubmit({ id: crypto.randomUUID(), category, title: String(form.get("title")).trim(), summary: String(form.get("summary")).trim(), establishment: String(form.get("establishment")).trim(), address: String(form.get("address")).trim(), schedule: String(form.get("schedule")).trim(), lat: Number(form.get("lat")), lng: Number(form.get("lng")), image: categoryImages[category], status: "Pendiente", date: "Hace un momento" });
    setSent(true);
  }
  return <Dialog open={open} onOpenChange={value => { onOpenChange(value); if (!value) setSent(false); }}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl p-6">
    <DialogHeader className="mb-4"><DialogTitle className="text-lg font-bold">{sent ? "¡Tu aviso está en camino!" : "Publicar nuevo aviso o evento"}</DialogTitle><DialogDescription className="text-xs">{sent ? "Quedó pendiente de revisión municipal." : "Completa la información como Prestador Local"}</DialogDescription></DialogHeader>
    {sent ? <div className="py-6 text-center"><CircleCheck className="mx-auto text-primary mb-4" size={48} /><p className="text-sm text-muted-foreground mb-6">Estado: Pendiente. El administrador municipal podrá revisarlo y aprobarlo.</p><Button className="w-full h-11" onClick={() => { onOpenChange(false); setSent(false); }}>Entendido</Button></div> :
      <form className="notice-form space-y-4" onSubmit={submit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="form-field">Establecimiento<input name="establishment" required maxLength={80} placeholder="Nombre de tu negocio" className="h-10" /></label>
          <label className="form-field">Categoría<select name="category" defaultValue="Mercados" className="h-10">{categories.filter(c => c !== "Todos").map(c => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label className="form-field">Título del aviso o evento<input name="title" required maxLength={120} placeholder="¿Qué quieres compartir con la comuna?" className="h-10" /></label>
        <label className="form-field">Descripción detallada<textarea name="summary" required maxLength={500} placeholder="Cuéntanos los detalles de tu actividad, oferta o evento" className="min-h-[100px]" /></label>
        <label className="form-field">Dirección exacta<input name="address" required maxLength={150} placeholder="Calle y número, Casablanca" className="h-10" /></label>
        <label className="form-field">Días y horario<input name="schedule" required maxLength={100} placeholder="Ej. Sábado y Domingo · 09:00–18:00" className="h-10" /></label>
        <div className="grid grid-cols-2 gap-4">
          <label className="form-field">Latitud<input name="lat" type="number" step="any" min="-90" max="90" required defaultValue="-33.3167" className="h-10" /></label>
          <label className="form-field">Longitud<input name="lng" type="number" step="any" min="-180" max="180" required defaultValue="-71.4000" className="h-10" /></label>
        </div>
        <div className="pt-2"><Button type="submit" className="w-full h-12 font-semibold text-sm shadow-md"><Send className="mr-2" size={16} />Enviar aviso para revisión</Button></div>
      </form>}
  </DialogContent></Dialog>;
}

export function EditNoticeDialog({ notice, open, onOpenChange, onSave }: {
  notice: Notice | undefined; open: boolean; onOpenChange: (open: boolean) => void; onSave: (notice: Notice) => void;
}) {
  if (!notice) return null;
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category")) as Category;
    onSave({
      ...notice,
      category,
      establishment: String(form.get("establishment")).trim(),
      title: String(form.get("title")).trim(),
      summary: String(form.get("summary")).trim(),
      address: String(form.get("address")).trim(),
      schedule: String(form.get("schedule")).trim(),
      lat: Number(form.get("lat")),
      lng: Number(form.get("lng")),
    });
    onOpenChange(false);
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl p-6">
    <DialogHeader className="mb-4"><DialogTitle className="text-lg font-bold">Editar establecimiento o aviso</DialogTitle><DialogDescription className="text-xs">Admin Municipal · Modificar detalles, dirección, horario o coordenadas</DialogDescription></DialogHeader>
    <form className="notice-form space-y-4" onSubmit={save}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="form-field">Establecimiento<input name="establishment" defaultValue={notice.establishment} required maxLength={80} className="h-10" /></label>
        <label className="form-field">Categoría<select name="category" defaultValue={notice.category} className="h-10">{categories.filter(c => c !== "Todos").map(c => <option key={c}>{c}</option>)}</select></label>
      </div>
      <label className="form-field">Título<input name="title" defaultValue={notice.title} required maxLength={120} className="h-10" /></label>
      <label className="form-field">Descripción<textarea name="summary" defaultValue={notice.summary} required maxLength={500} className="min-h-[100px]" /></label>
      <label className="form-field">Dirección<input name="address" defaultValue={notice.address} required maxLength={150} className="h-10" /></label>
      <label className="form-field">Días y horario<input name="schedule" defaultValue={notice.schedule} required maxLength={100} className="h-10" /></label>
      <div className="grid grid-cols-2 gap-4">
        <label className="form-field">Latitud<input name="lat" type="number" step="any" min="-90" max="90" required defaultValue={notice.lat} className="h-10" /></label>
        <label className="form-field">Longitud<input name="lng" type="number" step="any" min="-180" max="180" required defaultValue={notice.lng} className="h-10" /></label>
      </div>
      <div className="pt-2"><Button type="submit" className="w-full h-12 font-semibold text-sm shadow-md">Guardar cambios</Button></div>
    </form>
  </DialogContent></Dialog>;
}

export function ModerationDrawer({ open, onOpenChange, notices, onModerate, onUpdate }: {
  open: boolean; onOpenChange: (open: boolean) => void; notices: Notice[]; onModerate: (id: string, status: "Publicado" | "Oculto") => void; onUpdate: (notice: Notice) => void;
}) {
  const [tab, setTab] = useState<"Pendiente" | "Publicado" | "Oculto">("Pendiente");
  const [editingNotice, setEditingNotice] = useState<Notice>();
  const pending = notices.filter(n => n.status === "Pendiente");
  return <>
    <Sheet open={open} onOpenChange={onOpenChange}><SheetContent className="w-full sm:max-w-md overflow-y-auto">
      <SheetHeader><SheetTitle>El valle, en buenas manos</SheetTitle><SheetDescription>Moderación y Edición Municipal · Admin Municipal</SheetDescription></SheetHeader>
      <div className="flex gap-1 mt-6 border-b border-border pb-3">{(["Pendiente", "Publicado", "Oculto"] as const).map(t => <Button key={t} size="sm" variant={tab === t ? "secondary" : "ghost"} onClick={() => setTab(t)}>{t}{t === "Pendiente" ? ` (${pending.length})` : ""}</Button>)}</div>
      <div>{notices.filter(n => n.status === tab).map(n => <article key={n.id} className="moderation-row"><span className={`category-label text-[10px] tone-${categoryTone[n.category]}`}><CategoryIcon category={n.category} />{n.category}</span><h3 className="font-semibold text-sm mt-2 leading-relaxed">{n.title}</h3><p className="text-xs text-muted-foreground mt-2"><strong>{n.establishment}</strong> · {n.address}</p><p className="text-xs text-muted-foreground mt-2 leading-relaxed">{n.summary}</p><div className="flex flex-wrap gap-2 mt-3">{n.status !== "Publicado" && <Button size="sm" onClick={() => onModerate(n.id, "Publicado")}><Check />Aprobar</Button>}{n.status !== "Oculto" && <Button variant="outline" size="sm" onClick={() => onModerate(n.id, "Oculto")}><EyeOff />Ocultar</Button>}<Button variant="outline" size="sm" onClick={() => setEditingNotice(n)}><Pencil size={14} />Editar</Button></div></article>)}
        {notices.filter(n => n.status === tab).length === 0 && <div className="text-center py-8 text-muted-foreground"><Clock size={24} className="mx-auto mb-3" /><p className="text-xs">No hay avisos en este estado.</p></div>}
      </div>
      <section className="mt-8 border-t border-border pt-5"><h3 className="text-sm font-semibold flex gap-2 items-center"><BarChart3 size={16} />El pulso de nuestra comuna</h3><p className="text-[10px] text-muted-foreground mt-2">Avisos publicados por categoría · Sin datos personales</p>{categories.filter(c => c !== "Todos").map(c => {
        const count = notices.filter(n => n.category === c && n.status === "Publicado").length;
        return <div className="metric-row" key={c}><span>{c}</span><div className="metric-bar"><progress value={count} max={Math.max(1, notices.filter(n => n.status === "Publicado").length)} /></div><strong>{count}</strong></div>;
      })}</section>
    </SheetContent></Sheet>
    <EditNoticeDialog notice={editingNotice} open={Boolean(editingNotice)} onOpenChange={open => { if (!open) setEditingNotice(undefined); }} onSave={onUpdate} />
  </>;
}