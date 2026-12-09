import type { IPhone } from "./iphone-filters";

export type IPhoneLine = "SE" | "base" | "Pro" | "Pro Max";
export const iphoneLines: { id: IPhoneLine; title: string; note: string }[] = [
  { id: "base", title: "iPhone estándar", note: "Modelos base, mini y Plus" },
  { id: "Pro", title: "iPhone Pro", note: "Gama alta compacta" },
  { id: "Pro Max", title: "iPhone Pro Max", note: "Pantalla más grande y mejor batería" },
  { id: "SE", title: "iPhone SE", note: "Compacto y económico" },
];

export function iphoneLine(phone: IPhone): IPhoneLine {
  if (/\bSE\b/i.test(phone.name)) return "SE";
  if (/Pro Max/i.test(phone.name)) return "Pro Max";
  if (/\bPro\b/i.test(phone.name)) return "Pro";
  return "base";
}
