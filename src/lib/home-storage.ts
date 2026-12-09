import { androidPhones } from "@/lib/android-catalog";
import { iphones } from "@/lib/iphone-catalog";
import { samsungPhones } from "@/lib/samsung-catalog";
import { xiaomiPhones } from "@/lib/xiaomi-catalog";

/** Los productos del inicio no traen almacenamiento: se toma del mismo modelo en los catálogos completos. */
const all = [...iphones, ...samsungPhones, ...xiaomiPhones, ...androidPhones];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stripBrand = (n: string) => n.replace(/^(samsung|apple|xiaomi) /, "");
// Se indexa por nombre completo y por nombre sin marca ("Samsung Galaxy S24" y "Galaxy S24" encuentran lo mismo).
const index = new Map<string, number[]>();
for (const p of all) { const n = norm(p.name); index.set(n, p.storage); if (!index.has(stripBrand(n))) index.set(stripBrand(n), p.storage); }

export function homeStorage(name: string): number[] {
  const n = norm(name);
  return index.get(n) ?? index.get(stripBrand(n)) ?? [];
}
