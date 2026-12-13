import { z } from "zod";

export const categories = [
  "Todos",
  "Noticias",
  "Mercados",
  "Viñas",
  "Gastronomía",
  "Servicios",
] as const;
export type Category = Exclude<(typeof categories)[number], "Todos">;
export type Role = "Visitante" | "Prestador Local" | "Admin Municipal";
export type Status = "Publicado" | "Pendiente" | "Oculto";
export interface Notice {
  author?: string;
  id: string;
  category: Category;
  title: string;
  summary: string;
  establishment: string;
  image: string;
  images?: string[];
  address: string;
  schedule: string;
  lat: number;
  lng: number;
  date: string;
  status: Status;
  featured?: boolean;
}
export const categoryTone: Record<Category, string> = {
  Noticias: "coastal",
  Mercados: "market",
  Viñas: "vineyard",
  Gastronomía: "gastronomy",
  Servicios: "coastal",
};
export const categoryImages: Record<Category, string> = {
  Noticias:
    "https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1200&auto=format&fit=crop",
  Mercados:
    "https://images.unsplash.com/photo-1488459716770-3445839ff579?q=80&w=1200&auto=format&fit=crop",
  Viñas:
    "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?q=80&w=1200&auto=format&fit=crop",
  Gastronomía:
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1200&auto=format&fit=crop",
  Servicios:
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1200&auto=format&fit=crop",
};

export const MAX_NOTICE_IMAGES = 5;

export const CASABLANCA_BOUNDS = {
  minLat: -33.55,
  maxLat: -33.12,
  minLng: -71.78,
  maxLng: -71.22,
} as const;

export function isCasablancaCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= CASABLANCA_BOUNDS.minLat &&
    lat <= CASABLANCA_BOUNDS.maxLat &&
    lng >= CASABLANCA_BOUNDS.minLng &&
    lng <= CASABLANCA_BOUNDS.maxLng
  );
}

export const noticeDraftSchema = z
  .object({
    title: z.string().trim().min(8).max(120),
    summary: z.string().trim().min(20).max(500),
    establishment: z.string().trim().min(3).max(80),
    address: z.string().trim().min(5).max(150),
    schedule: z.string().trim().min(3).max(100),
    category: z.enum(["Noticias", "Mercados", "Viñas", "Gastronomía", "Servicios"]),
    lat: z.number(),
    lng: z.number(),
  })
  .superRefine((value, ctx) => {
    if (!isCasablancaCoordinate(value.lat, value.lng)) {
      ctx.addIssue({
        code: "custom",
        message: "coordinates",
        path: ["lat"],
      });
    }
  });

export type NoticeDraft = z.infer<typeof noticeDraftSchema>;

export function getNoticeImages(notice: Pick<Notice, "image" | "images">): string[] {
  const images = notice.images
    ?.filter((image) => image.trim().length > 0)
    .slice(0, MAX_NOTICE_IMAGES);
  return images?.length ? images : [notice.image];
}

export function createNoticeId(): string {
  const cryptoApi = globalThis.crypto;
  const bytes = new Uint8Array(16);
  if (typeof cryptoApi?.getRandomValues === "function") {
    cryptoApi.getRandomValues(bytes);
  } else {
    bytes.forEach((_, index) => {
      bytes[index] = Math.floor(Math.random() * 256);
    });
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const initialNotices: Notice[] = [
  {
    id: "18",
    category: "Noticias",
    title: "Plaza de Armas de Casablanca: Corazón histórico y punto de encuentro",
    summary:
      "El epicentro de la vida comunal, ferias artesanales, paseos familiares y eventos cívicos en el centro de Casablanca.",
    establishment: "Plaza de Armas",
    image:
      "https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "Constitución 100, Casablanca, Valparaíso",
    schedule: "Abierto 24 horas · Acceso público",
    lat: -33.3205262,
    lng: -71.4100019,
    date: "Nuevo",
    status: "Publicado",
    featured: true,
  },
  {
    id: "19",
    category: "Servicios",
    title: "Ilustre Municipalidad de Casablanca: Trámites, Servicios y Gestión Comunal",
    summary:
      "Sede de la Ilustre Municipalidad de Casablanca (Av. Constitución #111), encabezada por el alcalde Rodrigo Martínez Roca. Teléfono central: 32-227 7400. Seguridad municipal: +56 9 6819 7523. Oficina de Turismo: Calle Maipú #39. Entidad rectora del desarrollo comunal, turismo, patrimonio, Concejo Municipal y eventos como el III Encuentro de Turismo 2026.",
    establishment: "Ilustre Municipalidad de Casablanca",
    image: `${import.meta.env.BASE_URL}images/escudo-casablanca.png`,
    address: "Av. Constitución #111, Casablanca, Valparaíso",
    schedule: "Lunes a Viernes · Teléfono central: 32-227 7400 (Seguridad 24/7: +56 9 6819 7523)",
    lat: -33.3197399,
    lng: -71.4103608,
    date: "Institucional",
    status: "Publicado",
    featured: true,
  },
  {
    id: "iglesia-casablanca",
    category: "Servicios",
    title: "Iglesia de Casablanca: patrimonio junto a la Plaza de Armas",
    summary:
      "La iglesia del centro de Casablanca, junto a la Plaza de Armas. Un referente arquitectónico y patrimonial de la comuna.",
    establishment: "Iglesia de Casablanca",
    image: `${import.meta.env.BASE_URL}images/iglesia-casablanca.png`,
    address: "Plaza de Armas, Casablanca, Valparaíso",
    schedule: "Consulta los horarios de visita y celebraciones con la parroquia.",
    lat: -33.3205262,
    lng: -71.4100019,
    date: "Patrimonio comunal",
    status: "Publicado",
  },
  {
    id: "15",
    category: "Servicios",
    title: "Skydive Aloha: Centro de Paracaidismo y Caída Libre",
    summary:
      "Centro de caída libre en Tapihue, Casablanca. Vive la mejor experiencia de paracaidismo con vistas incomparables del valle. Valoración: 4.8★ (156 reseñas). Amigable con LGBTQ+. Sitio oficial: skydivealoha.cl",
    establishment: "Skydive Aloha",
    image:
      "https://images.unsplash.com/photo-1521673630659-1e3381a1792e?q=80&w=1200&auto=format&fit=crop",
    address: "Tapihue, Casablanca, Valparaíso",
    schedule: "Abierto · Cierra a las 20:00 (Tel: 9 4355 5525)",
    lat: -33.28,
    lng: -71.37,
    date: "Nuevo",
    status: "Publicado",
  },
  {
    id: "16",
    category: "Servicios",
    title: "Estadio Municipal Arturo Echazarreta",
    summary:
      "Principal recinto deportivo de la comuna ubicado en Av. Punta Arenas 251. Espacio abierto para la comunidad, eventos y actividades locales. Valoración: 4.2★ (619 reseñas).",
    establishment: "Estadio Municipal Arturo Echazarreta",
    image:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1200&auto=format&fit=crop",
    address: "Av. Punta Arenas 251, 2480363 Casablanca, Valparaíso",
    schedule: "Abierto · Lunes a domingo (Tel: (32) 227 7400)",
    lat: -33.318,
    lng: -71.406,
    date: "Nuevo",
    status: "Publicado",
  },
  {
    id: "17",
    category: "Viñas",
    title: "Viña Terranoble Casablanca",
    summary:
      "Oficinas y viñedos ubicados en F-830, Casablanca. Vinos excepcionales con el carácter único del valle de clima frío. Valoración: 4.6★ (9 reseñas). Sitio oficial: terranoble.cl",
    establishment: "Viña Terranoble",
    image:
      "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1516594915697-87eb3b1c14ea?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "F-830, Casablanca, Valparaíso",
    schedule: "Lunes a viernes · 09:00–18:00",
    lat: -33.305,
    lng: -71.415,
    date: "Nuevo",
    status: "Publicado",
  },
  {
    id: "1",
    category: "Viñas",
    title: "Un brindis por el valle: vive la experiencia de Viña Casas del Bosque",
    summary:
      "Recorre sus viñedos en bicicleta, descubre los aromas de nuestros vinos y disfruta una tarde inolvidable entre las colinas del valle de Casablanca.",
    establishment: "Viña Casas del Bosque",
    image:
      "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?q=80&w=1200&auto=format&fit=crop",
    address: "Camino a Lo Ovalle s/n, Casablanca",
    schedule: "Lunes a domingo · 10:00–18:00",
    lat: -33.3187933,
    lng: -71.4355008,
    date: "Hace 2 horas",
    status: "Publicado",
    featured: true,
  },
  {
    id: "2",
    category: "Mercados",
    title: "Del campo a tu mesa: vuelve la feria tradicional de productores locales",
    summary:
      "Frutas de estación, verduras frescas del valle y productos artesanales hechos con dedicación. Este sábado, ven a compartir con quienes cultivan nuestra tierra.",
    establishment: "Feria de Productores de Casablanca",
    image:
      "https://images.unsplash.com/photo-1488459716770-3445839ff579?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1488459716770-3445839ff579?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1506617420156-8e4536971650?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "Plaza de Armas, Constitución 100, Casablanca",
    schedule: "Sábados · 09:00–14:00",
    lat: -33.3205262,
    lng: -71.4100019,
    date: "Hace 4 horas",
    status: "Publicado",
  },
  {
    id: "3",
    category: "Gastronomía",
    title: "Sabores que cuentan nuestra historia: nuevo menú en Restaurante Tanino",
    summary:
      "Una cocina de autor inspirada en la temporada, reuniendo lo mejor del valle y el mar en cada plato con maridaje de excelencia.",
    establishment: "Restaurante Tanino",
    image:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "Camino a Lo Ovalle s/n, Casablanca",
    schedule: "Martes a domingo · 12:30–17:00",
    lat: -33.3188863,
    lng: -71.4353442,
    date: "Hace 5 horas",
    status: "Publicado",
  },
  {
    id: "4",
    category: "Noticias",
    title: "Quintay nos espera: una escapada al encuentro del mar y la historia",
    summary:
      "La caleta de pescadores, su museo ballenero y un paisaje costero único que invita a detenerse y disfrutar en familia.",
    establishment: "Caleta Quintay",
    image:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1200&auto=format&fit=crop",
    address: "Caleta Quintay, Casablanca",
    schedule: "Acceso público · Todos los días",
    lat: -33.191,
    lng: -71.702,
    date: "Hace 7 horas",
    status: "Publicado",
  },
  {
    id: "5",
    category: "Viñas",
    title: "El arte del vino orgánico en Viña Veramonte",
    summary:
      "Una visita guiada imperdible por los viñedos sustentables y cata exclusiva para descubrir el carácter vibrante del valle.",
    establishment: "Viña Veramonte",
    image:
      "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1516594915697-87eb3b1c14ea?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "Ruta 68, km 66, Casablanca",
    schedule: "Lunes a domingo · 10:00–17:00",
    lat: -33.370621,
    lng: -71.2933188,
    date: "Hace 8 horas",
    status: "Publicado",
  },
  {
    id: "6",
    category: "Servicios",
    title: "Biblioteca abierta: un espacio para el encuentro y la cultura",
    summary:
      "Talleres literarios, salas de lectura y actividades comunitarias gratuitas para todas las edades en el corazón de Casablanca.",
    establishment: "Biblioteca Municipal",
    image:
      "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=1200&auto=format&fit=crop",
    address: "Av. Portales 2, Casablanca",
    schedule: "Lunes a viernes · 09:00–18:00",
    lat: -33.322,
    lng: -71.401,
    date: "Hace 9 horas",
    status: "Publicado",
  },
  {
    id: "7",
    category: "Mercados",
    title: "Manos del valle: feria de arte y oficios locales",
    summary:
      "Cerámica en gres, tejidos en lana natural y piezas de orfebrería creadas por artesanos de nuestra comuna.",
    establishment: "Centro Cultural de Casablanca",
    image:
      "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "Av. Portales 2, Casablanca",
    schedule: "Domingo · 10:00–17:00",
    lat: -33.3207028,
    lng: -71.4112093,
    date: "Ayer",
    status: "Publicado",
  },
  {
    id: "8",
    category: "Viñas",
    title: "Tradición ancestral en tinajas de greda en Bodegas RE",
    summary:
      "Conoce un concepto único de vinificación que fusiona ancestralidad y modernidad entre jardines y barricas centenarias.",
    establishment: "Bodegas RE",
    image:
      "https://images.unsplash.com/photo-1574781330855-d0db8cc6a79c?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1574781330855-d0db8cc6a79c?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1516594915697-87eb3b1c14ea?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "Camino a Lo Ovalle km 1, Casablanca",
    schedule: "Lunes a sábado · 10:00–17:00",
    lat: -33.304247,
    lng: -71.3976778,
    date: "Ayer",
    status: "Publicado",
  },
  {
    id: "9",
    category: "Gastronomía",
    title: "Pan de campo y repostería artesanal en Sabores de Casablanca",
    summary:
      "Aromas irresistibles, empanadas de horno y pasteles caseros para disfrutar en una acogedora casona típica del valle.",
    establishment: "Sabores de Casablanca",
    image:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=1200&auto=format&fit=crop",
    address: "Av. Constitución 230, Casablanca",
    schedule: "Martes a domingo · 08:30–19:00",
    lat: -33.316,
    lng: -71.411,
    date: "Ayer",
    status: "Publicado",
  },
  {
    id: "10",
    category: "Noticias",
    title: "Fiesta de la Vendimia Valle de Casablanca",
    summary:
      "Conciertos al aire libre y muestras gastronómicas para disfrutar en familia este fin de semana en el centro histórico.",
    establishment: "Fiesta de la Vendimia",
    image:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1200&auto=format&fit=crop",
    address: "Plaza de Armas, Casablanca",
    schedule: "Viernes · 17:00–20:00",
    lat: -33.3205262,
    lng: -71.4100019,
    date: "Hace 2 días",
    status: "Publicado",
  },
  {
    id: "11",
    category: "Viñas",
    title: "Biodiversidad y vinos biodinámicos en Viña Emiliana",
    summary:
      "Recorrido por los viñedos orgánicos, animales de granja y una degustación excepcional de vinos de clima frío.",
    establishment: "Viña Emiliana",
    image:
      "https://images.unsplash.com/photo-1474722883778-792e21b2ff4a?q=80&w=1200&auto=format&fit=crop",
    images: [
      "https://images.unsplash.com/photo-1474722883778-792e21b2ff4a?q=80&w=1200&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?q=80&w=1200&auto=format&fit=crop",
    ],
    address: "Ruta 68, km 60, Casablanca",
    schedule: "Lunes a domingo · 10:00–17:00",
    lat: -33.3662785,
    lng: -71.298127,
    date: "Hace 2 días",
    status: "Publicado",
  },
  {
    id: "12",
    category: "Servicios",
    title: "Oficina de información y rutas turísticas comunales",
    summary:
      "Mapas detallados, recomendaciones de alojamiento y asesoría personalizada para recorrer cada rincón de Casablanca.",
    establishment: "Oficina de Turismo",
    image:
      "https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=1200&auto=format&fit=crop",
    address: "Constitución 111, Casablanca",
    schedule: "Lunes a viernes · 09:00–17:30",
    lat: -33.317,
    lng: -71.402,
    date: "Hace 3 días",
    status: "Publicado",
  },
  {
    id: "14",
    category: "Servicios",
    title: "Santuario Purísima de Lo Vásquez: fe e historia en la Ruta 68",
    summary:
      "Emblemático santuario mariano de la comuna de Casablanca, punto de encuentro espiritual para miles de peregrinos y visitantes durante todo el año.",
    establishment: "Santuario de Lo Vásquez",
    image:
      "https://images.unsplash.com/photo-1548625149-fc4a29cf7092?q=80&w=1200&auto=format&fit=crop",
    address: "Ruta 68, km 79, Casablanca",
    schedule: "Abierto todos los días · 08:00–19:00",
    lat: -33.2566467,
    lng: -71.4394252,
    date: "Patrimonio comunal",
    status: "Publicado",
  },
  {
    id: "13",
    author: "seed-lo-ovalle",
    category: "Mercados",
    title: "Muestrario de mieles y conservas de Lo Ovalle",
    summary:
      "Mieles artesanales de ulmo y quillay, mermeladas caseras y frutos secos producidos en el sector rural del valle.",
    establishment: "Productores de Lo Ovalle",
    image:
      "https://images.unsplash.com/photo-1587049352847-4a222e784d38?q=80&w=1200&auto=format&fit=crop",
    address: "Camino a Lo Ovalle, Casablanca",
    schedule: "Sábado · 09:00–15:00",
    lat: -33.278,
    lng: -71.424,
    date: "Recién enviado",
    status: "Pendiente",
  },
];

export function filterNotices(notices: Notice[], category: string, search: string) {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const keywords = normalize(search.trim()).split(/\s+/).filter(Boolean);
  return notices.filter((n) => {
    if (n.status !== "Publicado") return false;
    if (category !== "Todos" && n.category !== category) return false;
    if (keywords.length === 0) return true;
    const text = normalize(
      `${n.title} ${n.summary} ${n.establishment} ${n.category} ${n.address} ${n.schedule}`,
    );
    return keywords.every((keyword) => text.includes(keyword));
  });
}
export function canModerate(role: Role) {
  return role === "Admin Municipal";
}

export function canPublish(role: Role, actorId?: string) {
  return role === "Prestador Local" && Boolean(actorId);
}

export function ownsNotice(notice: Notice, actorId?: string) {
  return Boolean(actorId) && notice.author === actorId;
}

export function moderateNotice(
  notices: Notice[],
  id: string,
  status: "Publicado" | "Oculto",
  role: Role,
) {
  if (!canModerate(role)) return notices;
  return notices.map((n) => (n.id === id ? { ...n, status } : n));
}
export function submitNotice(notices: Notice[], notice: Notice, role: Role, actorId?: string) {
  if (!canPublish(role, actorId) || !actorId) return notices;
  return [{ ...notice, status: "Pendiente" as const, author: actorId }, ...notices];
}

export function updateNotice(notices: Notice[], updated: Notice, role: Role, actorId?: string) {
  if (role !== "Admin Municipal" && role !== "Prestador Local") return notices;
  return notices.map((notice) => {
    if (notice.id !== updated.id) return notice;
    if (role === "Prestador Local") {
      if (!ownsNotice(notice, actorId) || !actorId) return notice;
      return { ...updated, author: actorId, status: "Pendiente" as const };
    }
    return {
      ...updated,
      ...(notice.author ? { author: notice.author } : {}),
      status: notice.status,
    };
  });
}

export function deleteNotice(notices: Notice[], id: string, role: Role, actorId?: string) {
  if (role !== "Prestador Local" && role !== "Admin Municipal") return notices;
  return notices.filter((notice) => {
    if (notice.id !== id) return true;
    if (role === "Admin Municipal") return false;
    return !ownsNotice(notice, actorId);
  });
}
