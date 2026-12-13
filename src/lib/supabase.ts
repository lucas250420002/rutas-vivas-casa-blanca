import { createClient } from "@supabase/supabase-js";
import { categories, MAX_NOTICE_IMAGES, type Notice } from "./rutas";

const supabaseUrl =
  typeof import.meta !== "undefined" ? String(import.meta.env["VITE_SUPABASE_URL"] ?? "") : "";
const supabaseAnonKey =
  typeof import.meta !== "undefined" ? String(import.meta.env["VITE_SUPABASE_ANON_KEY"] ?? "") : "";

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

const TABLES = ["publicaciones", "notices"] as const;

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function asImages(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const images = value
    .filter((image): image is string => typeof image === "string")
    .slice(0, MAX_NOTICE_IMAGES);
  return images.length ? images : undefined;
}

export function mapRemoteNotice(row: unknown): Notice | null {
  if (!row || typeof row !== "object") return null;
  const data = row as Record<string, unknown>;
  const id = asString(data["id"]);
  const category = asString(data["category"]);
  const title = asString(data["title"]) ?? asString(data["titulo"]);
  const summary = asString(data["summary"]) ?? asString(data["descripcion"]);
  const establishment = asString(data["establishment"]) ?? asString(data["establecimiento"]);
  const image = asString(data["image"]) ?? asString(data["imagen"]);
  const address = asString(data["address"]) ?? asString(data["direccion"]);
  const schedule = asString(data["schedule"]) ?? asString(data["horario"]);
  const lat = asNumber(data["lat"]) ?? asNumber(data["latitud"]);
  const lng = asNumber(data["lng"]) ?? asNumber(data["longitud"]);
  const date = asString(data["date"]) ?? asString(data["fecha"]) ?? "";
  const status = asString(data["status"]) ?? asString(data["estado"]);
  const author = asString(data["author"]) ?? asString(data["autor"]);
  const images = asImages(data["images"]);
  if (
    !id ||
    !title ||
    !summary ||
    !establishment ||
    !image ||
    !address ||
    !schedule ||
    lat === undefined ||
    lng === undefined
  ) {
    return null;
  }
  if (!categories.some((item) => item === category && item !== "Todos")) return null;
  if (status !== "Publicado" && status !== "Pendiente" && status !== "Oculto") return null;
  return {
    id,
    category: category as Notice["category"],
    title,
    summary,
    establishment,
    image,
    ...(images ? { images } : {}),
    address,
    schedule,
    lat,
    lng,
    date,
    status,
    ...(author ? { author } : {}),
    ...(data["featured"] === true ? { featured: true } : {}),
  };
}

export function mergeNoticeLists(primary: Notice[], secondary: Notice[]): Notice[] {
  const byId = new Map(primary.map((notice) => [notice.id, notice]));
  for (const notice of secondary) {
    if (!byId.has(notice.id)) byId.set(notice.id, notice);
  }
  return [...byId.values()];
}

async function fromFirstAvailableTable<T>(
  run: (
    table: (typeof TABLES)[number],
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
) {
  let lastError: { message: string } | null = null;
  for (const table of TABLES) {
    const result = await run(table);
    if (!result.error && result.data) return result.data;
    lastError = result.error;
  }
  if (lastError) console.error("Supabase table access error:", lastError.message);
  return null;
}

export async function fetchSupabaseNotices(fallback: Notice[]): Promise<Notice[]> {
  if (!supabase) return fallback;
  try {
    const rows = await fromFirstAvailableTable(async (table) => supabase.from(table).select("*"));
    const mapped = (rows ?? [])
      .map(mapRemoteNotice)
      .filter((notice): notice is Notice => notice !== null);
    if (mapped.length === 0) return fallback;
    return mergeNoticeLists(mapped, fallback);
  } catch {
    return fallback;
  }
}

export async function addSupabaseNotice(notice: Notice) {
  if (!supabase) return;
  try {
    await fromFirstAvailableTable(async (table) => {
      const { error } = await supabase.from(table).insert([notice]);
      return { data: error ? null : [notice], error };
    });
  } catch (err) {
    console.error("Supabase insert error:", err);
  }
}

export async function updateSupabaseNotice(notice: Notice) {
  if (!supabase) return;
  try {
    await fromFirstAvailableTable(async (table) => {
      const { error } = await supabase.from(table).update(notice).eq("id", notice.id);
      return { data: error ? null : [notice], error };
    });
  } catch (err) {
    console.error("Supabase update error:", err);
  }
}

export async function updateSupabaseNoticeStatus(id: string, status: "Publicado" | "Oculto") {
  if (!supabase) return;
  try {
    await fromFirstAvailableTable(async (table) => {
      const { error } = await supabase.from(table).update({ status }).eq("id", id);
      return { data: error ? null : [{ id }], error };
    });
  } catch (err) {
    console.error("Supabase status update error:", err);
  }
}

export async function deleteSupabaseNotice(id: string) {
  if (!supabase) return;
  try {
    await fromFirstAvailableTable(async (table) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      return { data: error ? null : [{ id }], error };
    });
  } catch (err) {
    console.error("Supabase delete error:", err);
  }
}

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function uploadImageToSupabaseStorage(
  file: File,
  bucket = "imagenes-rutas",
): Promise<string> {
  if (!supabase) throw new Error("Supabase is not initialized.");
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Unsupported image type.");
  }
  const extension =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : file.type === "image/gif"
          ? "gif"
          : "jpg";
  const filePath = `notices/${crypto.randomUUID?.() ?? Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function signInWithSupabase(email: string, password: string) {
  if (!supabase) throw new Error("Supabase is not initialized.");
  return await supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithSupabase(email: string, password: string) {
  if (!supabase) throw new Error("Supabase is not initialized.");
  return await supabase.auth.signUp({ email, password });
}

export async function signOutFromSupabase() {
  if (!supabase) throw new Error("Supabase is not initialized.");
  return await supabase.auth.signOut();
}

export async function getSupabaseUser() {
  if (!supabase) return null;
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}
