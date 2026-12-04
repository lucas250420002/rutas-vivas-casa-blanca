import vineyard from "@/assets/vineyard.jpg.asset.json";
import market from "@/assets/market.jpg.asset.json";
import food from "@/assets/food.jpg.asset.json";
import coast from "@/assets/coast.jpg.asset.json";
import wine from "@/assets/wine.jpg.asset.json";
import town from "@/assets/town.jpg.asset.json";

export const categories = ["Todos", "Noticias", "Mercados", "Viñas", "Gastronomía", "Servicios"] as const;
export type Category = Exclude<(typeof categories)[number], "Todos">;
export type Role = "Visitante" | "Prestador Local" | "Admin Municipal";
export type Status = "Publicado" | "Pendiente" | "Oculto";
export interface Notice {
  id: string; category: Category; title: string; summary: string; establishment: string;
  image: string; address: string; schedule: string; lat: number; lng: number;
  date: string; status: Status; featured?: boolean;
}
export const categoryTone: Record<Category, string> = {
  Noticias: "coastal", Mercados: "market", Viñas: "vineyard", Gastronomía: "gastronomy", Servicios: "coastal",
};
export const categoryImages: Record<Category, string> = {
  Noticias: coast.url, Mercados: market.url, Viñas: vineyard.url, Gastronomía: food.url, Servicios: town.url,
};

export const initialNotices: Notice[] = [
  { id: "1", category: "Viñas", title: "Un brindis por el valle: vive la experiencia de Viña Casas del Bosque", summary: "Recorre sus viñedos, descubre los sabores de nuestros vinos y disfruta una tarde entre las colinas de Casablanca.", establishment: "Viña Casas del Bosque", image: vineyard.url, address: "Camino a Lo Ovalle s/n, Casablanca", schedule: "Lunes a domingo · 10:00–18:00", lat: -33.308, lng: -71.435, date: "Hace 2 horas", status: "Publicado", featured: true },
  { id: "2", category: "Mercados", title: "Del campo a tu mesa: vuelve la feria de productores locales", summary: "Frutas de temporada, verduras frescas y productos hechos con cariño. Este sábado, ven a conocer a quienes cultivan nuestra tierra.", establishment: "Feria de Casablanca", image: market.url, address: "Plaza de Armas, Constitución 100, Casablanca", schedule: "Sábados · 09:00–14:00", lat: -33.319, lng: -71.407, date: "Hace 4 horas", status: "Publicado" },
  { id: "3", category: "Gastronomía", title: "Sabores que cuentan nuestra historia", summary: "Una cocina de temporada que reúne productos del valle y el mar. Descubre el nuevo menú de Tanino y su maridaje local.", establishment: "Restaurante Tanino", image: food.url, address: "Camino a Lo Ovalle s/n, Casablanca", schedule: "Martes a domingo · 12:30–17:00", lat: -33.311, lng: -71.437, date: "Hace 5 horas", status: "Publicado" },
  { id: "4", category: "Noticias", title: "Quintay nos espera: una escapada al encuentro del mar", summary: "La caleta, sus pescadores y un paisaje que invita a detenerse. Redescubre uno de los rincones más queridos de nuestra comuna.", establishment: "Caleta Quintay", image: coast.url, address: "Caleta Quintay, Casablanca", schedule: "Acceso público · Todos los días", lat: -33.191, lng: -71.702, date: "Hace 7 horas", status: "Publicado" },
  { id: "5", category: "Viñas", title: "El arte del vino en Viña Veramonte", summary: "Una visita guiada por los viñedos orgánicos y una degustación para descubrir el carácter de nuestro valle.", establishment: "Viña Veramonte", image: wine.url, address: "Ruta 68, km 66, Casablanca", schedule: "Lunes a domingo · 10:00–17:00", lat: -33.294, lng: -71.354, date: "Hace 8 horas", status: "Publicado" },
  { id: "6", category: "Servicios", title: "Biblioteca abierta: un espacio para encontrarnos", summary: "Lecturas, talleres y nuevas historias para todas las edades. Consulta la programación de la biblioteca municipal.", establishment: "Biblioteca Municipal", image: town.url, address: "Av. Portales 2, Casablanca", schedule: "Lunes a viernes · 09:00–18:00", lat: -33.322, lng: -71.401, date: "Hace 9 horas", status: "Publicado" },
  { id: "7", category: "Mercados", title: "Manos del valle: encuentro de artesanos", summary: "Cerámica, tejidos y creaciones únicas de nuestros emprendedores. Un encuentro con los oficios y la identidad local.", establishment: "Centro Cultural de Casablanca", image: market.url, address: "Av. Portales 2, Casablanca", schedule: "Domingo · 10:00–17:00", lat: -33.32, lng: -71.402, date: "Ayer", status: "Publicado" },
  { id: "8", category: "Viñas", title: "Una tarde entre viñas en Bodegas RE", summary: "Conoce una forma distinta de hacer vino, entre antiguas tinajas y las tradiciones que dan vida a Casablanca.", establishment: "Bodegas RE", image: vineyard.url, address: "Camino a Lo Ovalle km 1, Casablanca", schedule: "Lunes a sábado · 10:00–17:00", lat: -33.293, lng: -71.415, date: "Ayer", status: "Publicado" },
  { id: "9", category: "Gastronomía", title: "Pan de campo y una pausa en el camino", summary: "El aroma del pan recién hecho y recetas familiares te esperan en una nueva jornada de sabores del campo.", establishment: "Sabores de Casablanca", image: food.url, address: "Av. Constitución 230, Casablanca", schedule: "Martes a domingo · 08:30–19:00", lat: -33.316, lng: -71.411, date: "Ayer", status: "Publicado" },
  { id: "10", category: "Noticias", title: "Nuevos encuentros en la Plaza de Armas", summary: "Música y actividades familiares llenan el centro de nuestra comuna. Una invitación a compartir y disfrutar lo local.", establishment: "Municipalidad de Casablanca", image: town.url, address: "Plaza de Armas, Casablanca", schedule: "Viernes · 17:00–20:00", lat: -33.315, lng: -71.405, date: "Hace 2 días", status: "Publicado" },
  { id: "11", category: "Viñas", title: "Descubre los vinos de clima frío de Viña Emiliana", summary: "Un recorrido por la agricultura orgánica y los vinos que reflejan el paisaje y la biodiversidad del valle.", establishment: "Viña Emiliana", image: vineyard.url, address: "Ruta 68, km 60, Casablanca", schedule: "Lunes a domingo · 10:00–17:00", lat: -33.306, lng: -71.33, date: "Hace 2 días", status: "Publicado" },
  { id: "12", category: "Servicios", title: "Punto de información turística del valle", summary: "Encuentra rutas, datos locales y orientación para tu próxima visita a los rincones de Casablanca.", establishment: "Oficina de Turismo", image: coast.url, address: "Constitución 111, Casablanca", schedule: "Lunes a viernes · 09:00–17:30", lat: -33.317, lng: -71.402, date: "Hace 3 días", status: "Publicado" },
  { id: "13", category: "Mercados", title: "Encuentro de productores de Lo Ovalle", summary: "Una jornada de productos de estación, conservas y oficios del valle para compartir en comunidad.", establishment: "Productores de Lo Ovalle", image: market.url, address: "Camino a Lo Ovalle, Casablanca", schedule: "Sábado · 09:00–15:00", lat: -33.278, lng: -71.424, date: "Recién enviado", status: "Pendiente" },
];

export function filterNotices(notices: Notice[], category: string, search: string) {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const query = normalize(search.trim());
  return notices.filter(n => n.status === "Publicado" && (category === "Todos" || n.category === category) && normalize(`${n.title} ${n.summary} ${n.establishment} ${n.category}`).includes(query));
}
export function moderateNotice(notices: Notice[], id: string, status: "Publicado" | "Oculto", role: Role) {
  if (role !== "Admin Municipal") return notices;
  return notices.map(n => n.id === id ? { ...n, status } : n);
}
export function submitNotice(notices: Notice[], notice: Notice, role: Role) {
  if (role !== "Prestador Local") return notices;
  return [{ ...notice, status: "Pendiente" as const }, ...notices];
}