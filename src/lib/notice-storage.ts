import { categories, initialNotices, MAX_NOTICE_IMAGES, type Notice } from "@/lib/rutas";

export const NOTICE_STORAGE_KEY = "rutas-vivas:notices:v1";
export const LANGUAGE_STORAGE_KEY = "rutas-vivas:lang:v1";
const NOTICE_DATA_MIGRATION_KEY = "rutas-vivas:notices:migration:v2";
const CHURCH_NOTICE_MIGRATION_KEY = "rutas-vivas:notices:iglesia-casablanca:v1";

function isNotice(value: unknown): value is Notice {
  if (!value || typeof value !== "object") return false;
  const notice = value as Partial<Notice>;
  return (
    typeof notice.id === "string" &&
    categories.some((category) => category === notice.category) &&
    typeof notice.title === "string" &&
    typeof notice.summary === "string" &&
    typeof notice.establishment === "string" &&
    typeof notice.image === "string" &&
    (notice.images === undefined ||
      (Array.isArray(notice.images) &&
        notice.images.length <= MAX_NOTICE_IMAGES &&
        notice.images.every((image) => typeof image === "string"))) &&
    typeof notice.address === "string" &&
    typeof notice.schedule === "string" &&
    typeof notice.lat === "number" &&
    Number.isFinite(notice.lat) &&
    typeof notice.lng === "number" &&
    Number.isFinite(notice.lng) &&
    typeof notice.date === "string" &&
    (notice.status === "Publicado" ||
      notice.status === "Pendiente" ||
      notice.status === "Oculto") &&
    (notice.author === undefined || typeof notice.author === "string")
  );
}

export function parseStoredNotices(value: string | null): Notice[] | null {
  if (value === null) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed) && parsed.every(isNotice)) return parsed;
  } catch (error) {
    console.error("Could not parse locally stored notices.", error);
  }
  return null;
}

export function loadLocalNotices(): Notice[] {
  if (typeof window === "undefined") return initialNotices;
  try {
    const stored = parseStoredNotices(window.localStorage.getItem(NOTICE_STORAGE_KEY));
    const dataMigrationComplete =
      window.localStorage.getItem(NOTICE_DATA_MIGRATION_KEY) === "complete";
    const churchNoticeMigrationComplete =
      window.localStorage.getItem(CHURCH_NOTICE_MIGRATION_KEY) === "complete";
    if (!stored) {
      if (!churchNoticeMigrationComplete) {
        window.localStorage.setItem(CHURCH_NOTICE_MIGRATION_KEY, "complete");
      }
      return initialNotices;
    }
    if (dataMigrationComplete && churchNoticeMigrationComplete) return stored;

    const seedNotices = new Map(initialNotices.map((notice) => [notice.id, notice]));
    const migrated = dataMigrationComplete
      ? [...stored]
      : stored.map((notice) => {
          const seed = seedNotices.get(notice.id);
          if (!seed) return notice;
          return {
            ...notice,
            ...(notice.id === "10" && notice.establishment === "Municipalidad de Casablanca"
              ? { establishment: seed.establishment }
              : {}),
            lat: seed.lat,
            lng: seed.lng,
            ...(seed.images && !notice.images?.length ? { images: seed.images } : {}),
          };
        });
    if (!dataMigrationComplete) {
      const savedIds = new Set(migrated.map((notice) => notice.id));
      const hasExistingSeed = stored.some((notice) => seedNotices.has(notice.id));
      const municipalOffice = seedNotices.get("19");
      if (hasExistingSeed && municipalOffice && !savedIds.has(municipalOffice.id)) {
        migrated.push(municipalOffice);
      }
    }

    if (!churchNoticeMigrationComplete) {
      const churchNotice = seedNotices.get("iglesia-casablanca");
      if (churchNotice && !migrated.some((notice) => notice.id === churchNotice.id)) {
        migrated.push(churchNotice);
      }
    }

    try {
      saveLocalNotices(migrated);
      if (!dataMigrationComplete) {
        window.localStorage.setItem(NOTICE_DATA_MIGRATION_KEY, "complete");
      }
      if (!churchNoticeMigrationComplete) {
        window.localStorage.setItem(CHURCH_NOTICE_MIGRATION_KEY, "complete");
      }
    } catch (error) {
      console.error("Could not migrate saved notice data.", error);
    }
    return migrated;
  } catch (error) {
    console.error("Could not read locally stored notices.", error);
    return initialNotices;
  }
}

export function saveLocalNotices(notices: Notice[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(NOTICE_STORAGE_KEY, JSON.stringify(notices));
}

export function loadLocalLanguage(): "es" | "en" | "fr" | "pt" {
  if (typeof window === "undefined") return "es";
  const language = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return language === "en" || language === "fr" || language === "pt" ? language : "es";
}

export function saveLocalLanguage(language: "es" | "en" | "fr" | "pt"): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
}
