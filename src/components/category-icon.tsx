import { Newspaper, ShoppingBasket, Grape, Utensils, Building2, LayoutGrid } from "lucide-react";
import type { Category } from "@/lib/rutas";
export function CategoryIcon({
  category,
  size = 14,
}: {
  category: Category | "Todos";
  size?: number;
}) {
  const Icon = {
    Todos: LayoutGrid,
    Noticias: Newspaper,
    Mercados: ShoppingBasket,
    Viñas: Grape,
    Gastronomía: Utensils,
    Servicios: Building2,
  }[category];
  return <Icon size={size} strokeWidth={1.8} />;
}
