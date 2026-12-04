import { createClient } from "@supabase/supabase-js";
import { Notice } from "./rutas";

const supabaseUrl = typeof window !== "undefined" ? (import.meta.env.VITE_SUPABASE_URL || "") : "";
const supabaseAnonKey = typeof window !== "undefined" ? (import.meta.env.VITE_SUPABASE_ANON_KEY || "") : "";

export const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export async function fetchSupabaseNotices(fallback: Notice[]): Promise<Notice[]> {
  if (!supabase) return fallback;
  try {
    const { data, error } = await supabase.from("notices").select("*").order("date", { ascending: false });
    if (error || !data || data.length === 0) return fallback;
    return data as Notice[];
  } catch {
    return fallback;
  }
}

export async function addSupabaseNotice(notice: Notice) {
  if (!supabase) return;
  try {
    await supabase.from("notices").insert([notice]);
  } catch (err) {
    console.error("Supabase insert error:", err);
  }
}

export async function updateSupabaseNoticeStatus(id: string, status: "Publicado" | "Oculto") {
  if (!supabase) return;
  try {
    await supabase.from("notices").update({ status }).eq("id", id);
  } catch (err) {
    console.error("Supabase update error:", err);
  }
}
