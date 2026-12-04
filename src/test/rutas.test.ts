import { describe, expect, it } from "vitest";
import { filterNotices, initialNotices, moderateNotice, submitNotice } from "@/lib/rutas";
describe("Rutas Vivas demo rules", () => {
  it("publishes provider submissions with Pendiente status", () => {
    const notice = initialNotices[0];
    if (!notice) throw new Error("Missing fixture");
    expect(submitNotice([], notice, "Prestador Local")[0]?.status).toBe("Pendiente");
  });
  it("does not allow visitors to submit", () => {
    const notice = initialNotices[0];
    if (!notice) throw new Error("Missing fixture");
    expect(submitNotice([], notice, "Visitante")).toEqual([]);
  });
  it("allows municipal administrators to approve pending posts", () => {
    expect(moderateNotice(initialNotices, "13", "Publicado", "Admin Municipal").find(n => n.id === "13")?.status).toBe("Publicado");
  });
  it("does not allow providers to approve posts", () => {
    expect(moderateNotice(initialNotices, "13", "Publicado", "Prestador Local").find(n => n.id === "13")?.status).toBe("Pendiente");
  });
  it("hides moderated posts from the public feed", () => {
    expect(filterNotices(moderateNotice(initialNotices, "1", "Oculto", "Admin Municipal"), "Todos", "").some(n => n.id === "1")).toBe(false);
  });
  it("filters by category and accent-insensitive search", () => {
    expect(filterNotices(initialNotices, "Viñas", "vina veramonte").map(n => n.id)).toEqual(["5"]);
  });
  it("excludes pending posts from the map and feed", () => {
    expect(filterNotices(initialNotices, "Todos", "").some(n => n.id === "13")).toBe(false);
  });
});