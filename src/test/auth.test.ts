import { describe, expect, it } from "vitest";
import { resolveOperationalRole } from "@/lib/auth";
import { providerApplicationDraftSchema } from "@/lib/provider-applications";

describe("Supabase account roles", () => {
  it("keeps every self-registered metadata role as a tourist", () => {
    expect(resolveOperationalRole("visitor@example.com", null, "visitor")).toBe("Visitante");
    expect(resolveOperationalRole("provider@example.com", null, "prestador_local")).toBe(
      "Visitante",
    );
  });

  it("grants administrator access only from trusted app metadata", () => {
    expect(resolveOperationalRole("admin@example.com", "admin", "visitor")).toBe("Admin Municipal");
    expect(resolveOperationalRole("admin@example.com", "admin_muni")).toBe("Admin Municipal");
    expect(resolveOperationalRole("user@example.com", null, "admin")).toBe("Visitante");
  });
});

describe("provider accreditation requests", () => {
  it("accepts valid details and trims submitted strings", () => {
    const result = providerApplicationDraftSchema.safeParse({
      nombreLocal: "  Viña del Valle  ",
      rutPatente: "",
      direccion: "  Camino a Casablanca 123  ",
      categoria: "Viñas",
      telefono: "+56 9 1234 5678",
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.nombreLocal).toBe("Viña del Valle");
  });

  it("rejects incomplete or unsupported application details", () => {
    expect(
      providerApplicationDraftSchema.safeParse({
        nombreLocal: "AB",
        rutPatente: "",
        direccion: "",
        categoria: "Otro",
        telefono: "123",
      }).success,
    ).toBe(false);
  });
});
