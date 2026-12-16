import { useEffect, useId, useState, type FormEvent } from "react";
import { Check, EyeOff, Send, BarChart3, CircleCheck, Clock, Pencil, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/category-icon";
import {
  categories,
  MAX_NOTICE_IMAGES,
  categoryImages,
  categoryTone,
  createNoticeId,
  getNoticeImages,
  noticeDraftSchema,
  type Category,
  type Notice,
  type Status,
} from "@/lib/rutas";
import { compressNoticeImage, remainingNoticeImageSlots } from "@/lib/image-uploads";
import { uploadImageToSupabaseStorage } from "@/lib/supabase";
import { categoryLabel, localizeNotice, type AppTranslations, type Language } from "@/lib/i18n";

function NoticeImagesField({
  images,
  onChange,
  onBusyChange,
  t,
}: {
  images: string[];
  onChange: (images: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
  t: AppTranslations;
}) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const inputId = useId();

  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    const availableSlots = remainingNoticeImageSlots(images.length);
    if (availableSlots === 0) {
      setError(t.imageLimit);
      return;
    }

    const selectedFiles = Array.from(files).slice(0, availableSlots);
    setError(selectedFiles.length < files.length ? t.imageLimit : "");
    setProcessing(true);
    onBusyChange?.(true);
    try {
      const processedImages = await Promise.all(
        selectedFiles.map(async (file) => {
          try {
            return await uploadImageToSupabaseStorage(file);
          } catch {
            return await compressNoticeImage(file);
          }
        }),
      );
      onChange([...images, ...processedImages]);
    } catch (uploadError) {
      console.error("Could not process notice images.", uploadError);
      setError(t.imageUploadError);
    } finally {
      setProcessing(false);
      onBusyChange?.(false);
    }
  }

  return (
    <div className="form-field">
      <label htmlFor={inputId}>{t.referenceImages}</label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        multiple
        disabled={processing || images.length >= MAX_NOTICE_IMAGES}
        onChange={(event) => {
          void addImages(event.currentTarget.files);
          event.currentTarget.value = "";
        }}
        className="image-upload-input"
      />
      {processing && (
        <p className="text-xs text-muted-foreground" role="status">
          {t.processingImages}
        </p>
      )}
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
      {images.length > 0 && (
        <div className="image-upload-grid">
          {images.map((image, index) => (
            <div className="image-upload-preview" key={`${image.slice(0, 40)}-${index}`}>
              <img src={image} alt={`${t.referenceImages} ${index + 1}`} />
              <button
                type="button"
                disabled={processing}
                aria-label={`${t.removeImage} ${index + 1}`}
                title={t.removeImage}
                onClick={() => onChange(images.filter((_, imageIndex) => imageIndex !== index))}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PublishDialog({
  open,
  onOpenChange,
  onSubmit,
  t,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (notice: Notice) => void;
  t: AppTranslations;
}) {
  const [sent, setSent] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [imagesProcessing, setImagesProcessing] = useState(false);
  const [formError, setFormError] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("-33.3167");
  const [lng, setLng] = useState("-71.4000");

  const casablancaPresets = [
    { label: "Plaza de Armas", address: "Plaza de Armas, Casablanca", lat: "-33.3167", lng: "-71.4000" },
    { label: "Municipalidad", address: "Av. Constitución #111, Casablanca", lat: "-33.3170", lng: "-71.4020" },
    { label: "Zona de Viñas", address: "F-830 Ruta del Vino, Casablanca", lat: "-33.3220", lng: "-71.4010" },
    { label: "Lo Vásquez", address: "Ruta 68 Km 78, Lo Vásquez", lat: "-33.2566", lng: "-71.4394" },
  ];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category")) as Category;
    const draft = noticeDraftSchema.safeParse({
      category,
      title: String(form.get("title")),
      summary: String(form.get("summary")),
      establishment: String(form.get("establishment")),
      address: String(form.get("address")),
      schedule: String(form.get("schedule")),
      lat: Number(form.get("lat")),
      lng: Number(form.get("lng")),
    });
    if (!draft.success) {
      setFormError(
        draft.error.issues.some((issue) => issue.message === "coordinates")
          ? t.invalidCoordinates
          : t.invalidNotice,
      );
      return;
    }
    setFormError("");
    onSubmit({
      id: createNoticeId(),
      ...draft.data,
      image: images[0] ?? categoryImages[category],
      images,
      status: "Pendiente",
      date: t.pendingDate,
    });
    setSent(true);
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value);
        if (!value) {
          setSent(false);
          setImages([]);
        }
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl p-6">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-lg font-bold">
            {sent ? t.publishSuccess : t.publishHeading}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {sent ? t.pendingReview : t.providerFormDescription}
          </DialogDescription>
        </DialogHeader>
        {sent ? (
          <div className="py-6 text-center">
            <CircleCheck className="mx-auto text-primary mb-4" size={48} />
            <p className="text-sm text-muted-foreground mb-6">{t.pendingExplanation}</p>
            <Button
              className="w-full h-11"
              onClick={() => {
                onOpenChange(false);
                setSent(false);
                setImages([]);
              }}
            >
              {t.understood}
            </Button>
          </div>
        ) : (
          <form className="notice-form space-y-4" onSubmit={submit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="form-field">
                {t.establishment}
                <input
                  name="establishment"
                  required
                  maxLength={80}
                  placeholder={t.businessNamePlaceholder}
                  className="h-10"
                />
              </label>
              <label className="form-field">
                {t.category}
                <select name="category" defaultValue="Mercados" className="h-10">
                  {categories
                    .filter((c) => c !== "Todos")
                    .map((c) => (
                      <option key={c} value={c}>
                        {categoryLabel(c, t)}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <label className="form-field">
              {t.noticeTitle}
              <input
                name="title"
                required
                maxLength={120}
                placeholder={t.noticeTitlePlaceholder}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.noticeDescription}
              <textarea
                name="summary"
                required
                maxLength={500}
                placeholder={t.noticeDescriptionPlaceholder}
                className="min-h-[100px]"
              />
            </label>
            <NoticeImagesField
              images={images}
              onChange={setImages}
              onBusyChange={setImagesProcessing}
              t={t}
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="form-field text-xs font-semibold text-muted-foreground">
                  Sugerencias rápidas (Casablanca)
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {casablancaPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setAddress(preset.address);
                      setLat(preset.lat);
                      setLng(preset.lng);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/85 transition"
                  >
                    📍 {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="form-field">
              {t.exactAddress}
              <input
                name="address"
                required
                maxLength={150}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.addressPlaceholder}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.daysAndHours}
              <input
                name="schedule"
                required
                maxLength={100}
                placeholder={t.schedulePlaceholder}
                className="h-10"
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="form-field">
                {t.latitude}
                <input
                  name="lat"
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  required
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="h-10"
                />
              </label>
              <label className="form-field">
                {t.longitude}
                <input
                  name="lng"
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  required
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="h-10"
                />
              </label>
            </div>
            {formError && (
              <p className="text-xs text-destructive" role="alert">
                {formError}
              </p>
            )}
            <div className="pt-2">
              <Button
                type="submit"
                disabled={imagesProcessing}
                className="w-full h-12 font-semibold text-sm shadow-md"
              >
                <Send className="mr-2" size={16} />
                {t.sendForReview}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function EditNoticeDialog({
  notice,
  open,
  onOpenChange,
  onSave,
  t,
  lang,
}: {
  notice: Notice | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (notice: Notice) => void;
  t: AppTranslations;
  lang: Language;
}) {
  const [images, setImages] = useState<string[]>([]);
  const [imagesProcessing, setImagesProcessing] = useState(false);
  const [formError, setFormError] = useState("");
  useEffect(() => {
    setImages(notice ? getNoticeImages(notice) : []);
    setFormError("");
  }, [notice]);
  if (!notice) return null;
  const currentNotice = notice;
  const localizedNotice = localizeNotice(currentNotice, lang);
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category")) as Category;
    const translatedOrEdited = (
      field: "title" | "summary" | "establishment" | "address" | "schedule",
    ) => {
      const submitted = String(form.get(field)).trim();
      return submitted === localizedNotice[field] ? currentNotice[field] : submitted;
    };
    const draft = noticeDraftSchema.safeParse({
      category,
      title: translatedOrEdited("title"),
      summary: translatedOrEdited("summary"),
      establishment: translatedOrEdited("establishment"),
      address: translatedOrEdited("address"),
      schedule: translatedOrEdited("schedule"),
      lat: Number(form.get("lat")),
      lng: Number(form.get("lng")),
    });
    if (!draft.success) {
      setFormError(
        draft.error.issues.some((issue) => issue.message === "coordinates")
          ? t.invalidCoordinates
          : t.invalidNotice,
      );
      return;
    }
    onSave({
      ...currentNotice,
      ...draft.data,
      image: images[0] ?? categoryImages[category],
      images,
    });
    onOpenChange(false);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl p-6">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-lg font-bold">{t.editNotice}</DialogTitle>
          <DialogDescription className="text-xs">{t.editDescription}</DialogDescription>
        </DialogHeader>
        <form className="notice-form space-y-4" onSubmit={save}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="form-field">
              {t.establishment}
              <input
                name="establishment"
                defaultValue={localizedNotice.establishment}
                required
                maxLength={80}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.category}
              <select name="category" defaultValue={currentNotice.category} className="h-10">
                {categories
                  .filter((c) => c !== "Todos")
                  .map((c) => (
                    <option key={c} value={c}>
                      {categoryLabel(c, t)}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <label className="form-field">
            {t.noticeTitle}
            <input
              name="title"
              defaultValue={localizedNotice.title}
              required
              maxLength={120}
              className="h-10"
            />
          </label>
          <label className="form-field">
            {t.noticeDescription}
            <textarea
              name="summary"
              defaultValue={localizedNotice.summary}
              required
              maxLength={500}
              className="min-h-[100px]"
            />
          </label>
          <label className="form-field">
            {t.exactAddress}
            <input
              name="address"
              defaultValue={localizedNotice.address}
              required
              maxLength={150}
              className="h-10"
            />
          </label>
          <label className="form-field">
            {t.daysAndHours}
            <input
              name="schedule"
              defaultValue={localizedNotice.schedule}
              required
              maxLength={100}
              className="h-10"
            />
          </label>
          <NoticeImagesField
            images={images}
            onChange={setImages}
            onBusyChange={setImagesProcessing}
            t={t}
          />
          <div className="grid grid-cols-2 gap-4">
            <label className="form-field">
              {t.latitude}
              <input
                name="lat"
                type="number"
                step="any"
                min="-90"
                max="90"
                required
                defaultValue={currentNotice.lat}
                className="h-10"
              />
            </label>
            <label className="form-field">
              {t.longitude}
              <input
                name="lng"
                type="number"
                step="any"
                min="-180"
                max="180"
                required
                defaultValue={currentNotice.lng}
                className="h-10"
              />
            </label>
          </div>
          {formError && (
            <p className="text-xs text-destructive" role="alert">
              {formError}
            </p>
          )}
          <div className="pt-2">
            <Button
              type="submit"
              disabled={imagesProcessing}
              className="w-full h-12 font-semibold text-sm shadow-md"
            >
              {t.saveChanges}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ModerationDrawer({
  open,
  onOpenChange,
  notices,
  onModerate,
  onUpdate,
  t,
  lang,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notices: Notice[];
  onModerate: (id: string, status: "Publicado" | "Oculto") => void;
  onUpdate: (notice: Notice) => void;
  t: AppTranslations;
  lang: Language;
}) {
  const [tab, setTab] = useState<"Pendiente" | "Publicado" | "Oculto">("Pendiente");
  const [editingNotice, setEditingNotice] = useState<Notice>();
  const pending = notices.filter((n) => n.status === "Pendiente");
  const statusLabel = (status: Status) =>
    status === "Pendiente"
      ? t.statusPending
      : status === "Publicado"
        ? t.statusPublished
        : t.statusHidden;
  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{t.moderationTitle}</SheetTitle>
            <SheetDescription>{t.moderationDescription}</SheetDescription>
          </SheetHeader>
          <div className="flex gap-1 mt-6 border-b border-border pb-3">
            {(["Pendiente", "Publicado", "Oculto"] as const).map((status) => (
              <Button
                key={status}
                size="sm"
                variant={tab === status ? "secondary" : "ghost"}
                onClick={() => setTab(status)}
              >
                {statusLabel(status)}
                {status === "Pendiente" ? ` (${pending.length})` : ""}
              </Button>
            ))}
          </div>
          <div>
            {notices
              .filter((n) => n.status === tab)
              .map((n) => {
                const content = localizeNotice(n, lang);
                return (
                  <article key={n.id} className="moderation-row">
                    <span className={`category-label text-[10px] tone-${categoryTone[n.category]}`}>
                      <CategoryIcon category={n.category} />
                      {categoryLabel(n.category, t)}
                    </span>
                    <h3 className="font-semibold text-sm mt-2 leading-relaxed">{content.title}</h3>
                    <p className="text-xs text-muted-foreground mt-2">
                      <strong>{content.establishment}</strong> · {content.address}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                      {content.summary}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {n.status !== "Publicado" && (
                        <Button size="sm" onClick={() => onModerate(n.id, "Publicado")}>
                          <Check />
                          {t.approve}
                        </Button>
                      )}
                      {n.status !== "Oculto" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onModerate(n.id, "Oculto")}
                        >
                          <EyeOff />
                          {t.hide}
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => setEditingNotice(n)}>
                        <Pencil size={14} />
                        {t.edit}
                      </Button>
                    </div>
                  </article>
                );
              })}
            {notices.filter((n) => n.status === tab).length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Clock size={24} className="mx-auto mb-3" />
                <p className="text-xs">{t.noNoticesInStatus}</p>
              </div>
            )}
          </div>
          <section className="mt-8 border-t border-border pt-5">
            <h3 className="text-sm font-semibold flex gap-2 items-center">
              <BarChart3 size={16} />
              {t.communityPulse}
            </h3>
            <p className="text-[10px] text-muted-foreground mt-2">{t.noticesByCategory}</p>
            {categories
              .filter((c) => c !== "Todos")
              .map((c) => {
                const count = notices.filter(
                  (n) => n.category === c && n.status === "Publicado",
                ).length;
                return (
                  <div className="metric-row" key={c}>
                    <span>{categoryLabel(c, t)}</span>
                    <div className="metric-bar">
                      <progress
                        value={count}
                        max={Math.max(1, notices.filter((n) => n.status === "Publicado").length)}
                      />
                    </div>
                    <strong>{count}</strong>
                  </div>
                );
              })}
          </section>
        </SheetContent>
      </Sheet>
      <EditNoticeDialog
        notice={editingNotice}
        open={Boolean(editingNotice)}
        onOpenChange={(open) => {
          if (!open) setEditingNotice(undefined);
        }}
        onSave={onUpdate}
        t={t}
        lang={lang}
      />
    </>
  );
}
