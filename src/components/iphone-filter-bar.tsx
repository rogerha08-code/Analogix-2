import { useState } from "react";
import { Search, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { emptyFilters, type IPhoneFilters, type IPhone } from "@/lib/iphone-filters";

export function IPhoneFilterBar({ items, filters, onChange, onPick, category = "iPhone", hide = [] }: { items: IPhone[]; filters: IPhoneFilters; onChange: (filters: IPhoneFilters) => void; onPick?: (phone: IPhone) => void; category?: string; hide?: (keyof IPhoneFilters)[] }) {
  const [open, setOpen] = useState(false);
  const terms = filters.query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/\s+/).filter(Boolean);
  const suggestions = terms.length ? items.filter(p => terms.every(t => p.name.toLowerCase().includes(t))).slice(0, 6) : [];
  const set = (key: keyof IPhoneFilters, value: string) => onChange({ ...filters, [key]: value });
  const options = [
    { key: "model" as const, label: "Modelo", values: items.map(p => p.name) },
    { key: "color" as const, label: "Color", values: [...new Set(items.flatMap(p => p.colors))].sort() },
    { key: "storage" as const, label: "Almacenamiento", values: [...new Set(items.flatMap(p => p.storage))].sort((a,b) => a-b).map(String) },
    { key: "network" as const, label: "Conectividad", values: ["5G", "4G"] },
    { key: "chip" as const, label: "Chip", values: [...new Set(items.flatMap(p => p.chip ? [p.chip] : []))] },
  ].filter(option => !hide.includes(option.key));
  const pricesKnown = items.some(p => p.price !== null);
  return <div className="border-y border-border py-7">
    <div className="relative">
    <div className="iphone-search flex h-14 items-center gap-3 rounded-lg border border-border bg-card px-4 transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      <Search className="size-5 shrink-0 text-primary" />
      <input aria-label={`Buscar ${category}`} placeholder={`Busca tu ${category}…`} value={filters.query} onChange={e => { set("query", e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => window.setTimeout(() => setOpen(false), 150)} onKeyDown={e => { if (e.key === "Escape") setOpen(false); }} className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" type="search" />
      {filters.query && <Button variant="ghost" size="icon" onClick={() => set("query", "")} aria-label="Borrar búsqueda"><X /></Button>}
    </div>
    {open && terms.length > 0 && <ul role="listbox" aria-label="Resultados" className="search-results absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
      {suggestions.length ? suggestions.map(p => <li key={p.id}><Button variant="ghost" onMouseDown={e => e.preventDefault()} onClick={() => { setOpen(false); onPick?.(p); }} className="flex h-auto w-full justify-start gap-3 rounded-none px-4 py-3 text-left text-sm">
        {p.image && <img src={p.image} alt="" className="size-10 shrink-0 object-contain" loading="lazy" />}
        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.name}</span><span className="block truncate text-xs text-muted-foreground">{[p.chip, p.screen ? `${p.screen}″` : null].filter(Boolean).join(" · ")}</span></span>
      </Button></li>) : <li className="px-4 py-3 text-sm text-muted-foreground">Sin resultados para “{filters.query}”</li>}
    </ul>}
    </div>
    <div className="mb-4 mt-6 flex items-center justify-between gap-3"><p className="flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal className="size-4" /> Filtrar por</p><Button variant="ghost" size="sm" onClick={() => onChange({ ...emptyFilters })}><RotateCcw className="size-3" /> Limpiar filtros</Button></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {options.map(option => <div key={option.key}>
        <label className="mb-2 block text-xs text-muted-foreground" id={`label-${option.key}`}>{option.label}</label>
        <Select value={filters[option.key] || "all"} onValueChange={v => set(option.key, v === "all" ? "" : v)} disabled={option.values.length === 0}>
          <SelectTrigger aria-labelledby={`label-${option.key}`} className="h-11 bg-card"><SelectValue placeholder="Todos" /></SelectTrigger>
          <SelectContent><SelectItem value="all">{option.values.length ? "Todos" : "Sin datos verificados"}</SelectItem>{option.values.map(v => <SelectItem value={v} key={v}>{v}{option.key === "storage" ? " GB" : ""}</SelectItem>)}</SelectContent>
        </Select>
      </div>)}
      {(["minPrice", "maxPrice"] as const).map(key => <label key={key} className="text-xs text-muted-foreground">{key === "minPrice" ? "Precio mínimo" : "Precio máximo"}<input type="number" min="0" aria-label={key === "minPrice" ? "Precio mínimo" : "Precio máximo"} disabled={!pricesKnown} placeholder={pricesKnown ? "RD$" : "Por confirmar"} value={filters[key]} onChange={e => set(key,e.target.value)} className="mt-2 h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-primary disabled:opacity-50" /></label>)}
    </div>
  </div>;
}