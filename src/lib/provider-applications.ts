import { z } from "zod";
import type { Role } from "./rutas";
import { supabase } from "./supabase";

export const providerApplicationDraftSchema = z.object({
  nombreLocal: z.string().trim().min(3).max(100),
  rutPatente: z.string().trim().max(40),
  direccion: z.string().trim().min(5).max(180),
  categoria: z.enum(["Mercados", "Viñas", "Gastronomía", "Servicios"]),
  telefono: z.string().trim().min(8).max(25),
});

export type ProviderApplicationDraft = z.infer<typeof providerApplicationDraftSchema>;
export type ProviderApplicationStatus = "pendiente" | "aprobada" | "rechazada";

export type ProviderApplication = ProviderApplicationDraft & {
  id: string;
  usuarioId: string;
  estado: ProviderApplicationStatus;
  createdAt: string;
};

function mapProviderApplication(row: unknown): ProviderApplication {
  if (!row || typeof row !== "object") throw new Error("invalid-provider-application");
  const data = row as Record<string, unknown>;
  const draft = providerApplicationDraftSchema.safeParse({
    nombreLocal: data["nombre_local"],
    rutPatente: data["rut_patente"] ?? "",
    direccion: data["direccion"],
    categoria: data["categoria"],
    telefono: data["telefono"],
  });
  const id = data["id"];
  const usuarioId = data["usuario_id"];
  const estado = data["estado_verificacion"];
  const createdAt = data["created_at"];
  if (
    !draft.success ||
    typeof id !== "string" ||
    typeof usuarioId !== "string" ||
    (estado !== "pendiente" && estado !== "aprobada" && estado !== "rechazada") ||
    typeof createdAt !== "string"
  ) {
    throw new Error("invalid-provider-application");
  }
  return { ...draft.data, id, usuarioId, estado, createdAt };
}

export async function getSupabaseProfileRole(userId: string): Promise<Role> {
  if (!supabase) throw new Error("auth-unavailable");
  const { data, error } = await supabase
    .from("perfiles_usuario")
    .select("rol")
    .eq("usuario_id", userId)
    .maybeSingle();
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") {
      throw new Error("rbac-not-configured");
    }
    throw error;
  }
  if (!data) return "Visitante";
  const roleVal = String(data["rol"] ?? "").trim().toLowerCase();
  if (roleVal === "prestador_local") return "Prestador Local";
  if (roleVal === "admin_municipal" || roleVal === "admin") return "Admin Municipal";
  return "Visitante";
}

export async function submitProviderApplication(
  userId: string,
  draft: ProviderApplicationDraft,
): Promise<ProviderApplication> {
  if (!supabase) throw new Error("auth-unavailable");
  const { data, error } = await supabase
    .from("solicitudes_prestador")
    .insert({
      usuario_id: userId,
      nombre_local: draft.nombreLocal,
      rut_patente: draft.rutPatente || null,
      direccion: draft.direccion,
      categoria: draft.categoria,
      telefono: draft.telefono,
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapProviderApplication(data);
}

export async function getMyProviderApplications(userId: string): Promise<ProviderApplication[]> {
  if (!supabase) throw new Error("auth-unavailable");
  const { data, error } = await supabase
    .from("solicitudes_prestador")
    .select("*")
    .eq("usuario_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapProviderApplication);
}

export async function getAllProviderApplications(): Promise<ProviderApplication[]> {
  if (!supabase) throw new Error("auth-unavailable");
  const { data, error } = await supabase
    .from("solicitudes_prestador")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(mapProviderApplication);
}

export async function reviewProviderApplication(id: string, approve: boolean): Promise<void> {
  if (!supabase) throw new Error("auth-unavailable");
  const { error } = await supabase.rpc("revisar_solicitud_prestador", {
    p_solicitud_id: id,
    p_aprobar: approve,
  });
  if (error) throw error;
}
