import { Package } from "lucide-react";
import { useStock } from "@/lib/admin-store";

/** Texto con las unidades disponibles de un producto (se actualiza solo cuando cambia el stock). */
export function StockBadge({ id, className = "" }: { id: string; className?: string }) {
  const n = useStock(id);
  const tone = n === 0 ? "text-destructive" : n <= 5 ? "text-primary" : "text-muted-foreground";
  const text = n === 0 ? "Agotado" : n === 1 ? "¡Última unidad disponible!" : n <= 5 ? `¡Solo quedan ${n} unidades!` : `${n} unidades disponibles`;
  return <p className={`flex items-center gap-2 text-sm font-medium ${tone} ${className}`} data-stock={n}><Package className="size-4" aria-hidden /> {text}</p>;
}
