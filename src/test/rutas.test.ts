import { describe, expect, it, vi } from "vitest";
import {
  createNoticeId,
  deleteNotice,
  filterNotices,
  getNoticeImages,
  initialNotices,
  MAX_NOTICE_IMAGES,
  moderateNotice,
  submitNotice,
  updateNotice,
} from "@/lib/rutas";
import { categoryLabel, localizeNotice, type Language, translations } from "@/lib/i18n";
import { loadLocalNotices, NOTICE_STORAGE_KEY, parseStoredNotices } from "@/lib/notice-storage";

describe("Rutas Vivas demo rules", () => {
  it("publishes provider submissions with Pendiente status", () => {
    const notice = initialNotices[0];
    if (!notice) throw new Error("Missing fixture");
    expect(submitNotice([], notice, "Prestador Local", "provider-1")[0]?.status).toBe("Pendiente");
  });
  it("does not allow visitors to submit", () => {
    const notice = initialNotices[0];
    if (!notice) throw new Error("Missing fixture");
    expect(submitNotice([], notice, "Visitante")).toEqual([]);
  });
  it("creates a valid ID without relying on randomUUID", () => {
    let value = 0;
    vi.stubGlobal("crypto", {
      randomUUID: () => {
        throw new TypeError("crypto.randomUUID is not a function");
      },
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(value++);
        return bytes;
      },
    });

    try {
      expect(createNoticeId()).toMatch(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i);
      expect(createNoticeId()).not.toBe(createNoticeId());
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("allows municipal administrators to approve pending posts", () => {
    expect(
      moderateNotice(initialNotices, "13", "Publicado", "Admin Municipal").find(
        (n) => n.id === "13",
      )?.status,
    ).toBe("Publicado");
  });
  it("does not allow providers to approve posts", () => {
    expect(
      moderateNotice(initialNotices, "13", "Publicado", "Prestador Local").find(
        (n) => n.id === "13",
      )?.status,
    ).toBe("Pendiente");
  });
  it("allows providers to edit and delete only their own notices", () => {
    const seedNotice = initialNotices[0];
    const publicNotice = initialNotices.find((notice) => notice.status === "Publicado");
    if (!seedNotice || !publicNotice) throw new Error("Missing test fixtures");
    const ownNotice = {
      ...seedNotice,
      id: "owned-notice",
      author: "provider-1",
      status: "Pendiente" as const,
    };
    const notices = [...initialNotices, ownNotice];

    const edited = updateNotice(
      notices,
      { ...ownNotice, title: "Título actualizado" },
      "Prestador Local",
      "provider-1",
    );
    expect(edited.find((notice) => notice.id === ownNotice.id)).toMatchObject({
      author: "provider-1",
      title: "Título actualizado",
      status: "Pendiente",
    });
    expect(
      updateNotice(
        notices,
        { ...publicNotice, title: "No autorizado" },
        "Prestador Local",
        "provider-1",
      ),
    ).toEqual(notices);
    expect(deleteNotice(initialNotices, publicNotice.id, "Prestador Local")).toEqual(
      initialNotices,
    );
    expect(deleteNotice(notices, ownNotice.id, "Prestador Local", "provider-1")).not.toContainEqual(
      ownNotice,
    );
  });
  it("rejects malformed saved notice data and accepts an empty list", () => {
    expect(parseStoredNotices("{invalid")).toBeNull();
    expect(parseStoredNotices(JSON.stringify([{ id: "broken" }]))).toBeNull();
    expect(parseStoredNotices("[]")).toEqual([]);
  });
  it("keeps legacy single-image notices readable and validates galleries", () => {
    const seed = initialNotices.find((notice) => notice.id === "18");
    if (!seed) throw new Error("Missing test fixture");
    const legacyNotice = { ...seed };
    delete legacyNotice.images;

    expect(parseStoredNotices(JSON.stringify([legacyNotice]))).toEqual([legacyNotice]);
    expect(getNoticeImages(legacyNotice)).toEqual([legacyNotice.image]);
    expect(getNoticeImages(seed)).toHaveLength(3);
    expect(
      parseStoredNotices(
        JSON.stringify([{ ...legacyNotice, images: Array(MAX_NOTICE_IMAGES + 1).fill("photo") }]),
      ),
    ).toBeNull();
  });
  it("migrates saved sample locations without replacing user-created notices", () => {
    const plaza = initialNotices.find((notice) => notice.id === "18");
    if (!plaza) throw new Error("Missing test fixture");
    const oldPlaza = { ...plaza, lat: -33.319, lng: -71.407 };
    delete oldPlaza.images;
    const userNotice = { ...plaza, id: "user-notice", title: "Aviso propio" };

    window.localStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify([oldPlaza, userNotice]));
    window.localStorage.removeItem("rutas-vivas:notices:migration:v2");
    try {
      const migrated = loadLocalNotices();
      expect(migrated.find((notice) => notice.id === "18")).toMatchObject({
        lat: -33.3205262,
        lng: -71.4100019,
      });
      expect(migrated.find((notice) => notice.id === "18")?.images).toHaveLength(3);
      expect(migrated.find((notice) => notice.id === "user-notice")?.title).toBe("Aviso propio");
      expect(migrated.some((notice) => notice.id === "19")).toBe(true);
      expect(migrated.some((notice) => notice.id === "iglesia-casablanca")).toBe(true);
    } finally {
      window.localStorage.removeItem(NOTICE_STORAGE_KEY);
      window.localStorage.removeItem("rutas-vivas:notices:migration:v2");
      window.localStorage.removeItem("rutas-vivas:notices:iglesia-casablanca:v1");
    }
  });
  it("hides moderated posts from the public feed", () => {
    expect(
      filterNotices(
        moderateNotice(initialNotices, "1", "Oculto", "Admin Municipal"),
        "Todos",
        "",
      ).some((n) => n.id === "1"),
    ).toBe(false);
  });
  it("filters by category and accent-insensitive search", () => {
    expect(filterNotices(initialNotices, "Viñas", "vina veramonte").map((n) => n.id)).toEqual([
      "5",
    ]);
  });
  it("excludes pending posts from the map and feed", () => {
    expect(filterNotices(initialNotices, "Todos", "").some((n) => n.id === "13")).toBe(false);
  });
  it("translates every demo notice while preserving its source data", () => {
    const sourceTitle = initialNotices[0]?.title;
    const languages: Language[] = ["en", "fr", "pt"];

    for (const language of languages) {
      for (const notice of initialNotices) {
        const localized = localizeNotice(notice, language);
        expect(localized.title).not.toBe(notice.title);
        expect(localized.summary).not.toBe(notice.summary);
        expect(localized.schedule).not.toBe(notice.schedule);
        expect(localized.date).not.toBe(notice.date);
      }
    }

    expect(initialNotices[0]?.title).toBe(sourceTitle);
    expect(categoryLabel("Todos", translations.en)).toBe("All");
    const englishNotices = initialNotices.map((notice) => localizeNotice(notice, "en"));
    expect(
      filterNotices(englishNotices, "Todos", "toast to the valley").map((notice) => notice.id),
    ).toContain("1");
    const userNotice = { id: "user-created", title: "Texto original" };
    expect(localizeNotice(userNotice, "en")).toBe(userNotice);
  });
});
