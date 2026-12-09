import { createFileRoute, Link } from "@tanstack/react-router";
import { formatPrice } from "@/lib/currency";
import { storagePrice } from "@/lib/storage-pricing";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Flame, MessageSquare, Smartphone, Check, Star, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { IPhoneCard } from "@/components/iphone-card";
import { IPhoneFilterBar } from "@/components/iphone-filter-bar";
import { iphones as baseIphones } from "@/lib/iphone-catalog";
import { getStock, useCatalogItems } from "@/lib/admin-store";
import { emptyFilters, filterIPhones, isIPhoneOffer, type IPhone } from "@/lib/iphone-filters";
import { iphoneReviewExamples } from "@/lib/iphone-reviews";
import { iphoneLine, iphoneLines, type IPhoneLine } from "@/lib/iphone-groups";
import { BrandLogo } from "@/components/brand-logo";
import { PhoneCartButton, usePhoneCart } from "@/components/phone-cart";
import { StockBadge } from "@/components/stock-badge";
import { AccountButton } from "@/components/account-button";
const banner = { url: "/images/iphone-cutouts/iphone-16-pro-cutout.png" };

const phrases = ["Los mejores precios todos los días", "Ofertas increíbles", "iPhones de la mejor calidad"];
export const Route = createFileRoute("/iphones")({
  head: () => ({ meta: [
    { title: "iPhone — 24 modelos | AnalogixTech" },
    { name: "description", content: "Compara 24 modelos de iPhone en AnalogixTech. Busca por modelo, color, almacenamiento y características verificadas de Apple." },
    { property: "og:title", content: "Catálogo iPhone | AnalogixTech" },
    { property: "og:description", content: "Explora los 24 iPhone, del SE al 16 Pro Max, con fotos originales y filtros." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: IPhonesPage,
});

function IPhonesPage() {
  // Catálogo con los precios, ofertas y productos que el administrador cambió desde /admin.
  const iphones = useCatalogItems("iphones", baseIphones);
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [line, setLine] = useState<IPhoneLine | "all">("all");
  const [phrase, setPhrase] = useState(0);
  const [selected, setSelected] = useState<IPhone | null>(null);
  const [color, setColor] = useState("");
  const [storage, setStorage] = useState("");
  const { add } = usePhoneCart();
  const grid = useRef<HTMLDivElement>(null);
  const results = useMemo(() => filterIPhones(iphones, filters).filter(p => line === "all" || iphoneLine(p) === line), [filters, line]);
  const regular = results;
  const offers = results.filter(isIPhoneOffer);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setPhrase(p => (p + 1) % phrases.length), 3600);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const cards = grid.current?.querySelectorAll("[data-iphone-card]");
    if (!cards) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) { cards.forEach(card => card.classList.add("is-visible")); return; }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px 60px 0px" });
    cards.forEach(card => { card.classList.add("reveal-ready"); observer.observe(card); });
    return () => observer.disconnect();
  }, [results]);
  function select(phone: IPhone) { setSelected(phone); setColor(phone.colors[0] ?? ""); setStorage(String(phone.storage[0] ?? "")); }

  return <main className="min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-10">
        <Link to="/" aria-label="AnalogixTech — volver al inicio"><BrandLogo className="h-auto w-44 md:w-60" /></Link>
        <div className="flex items-center gap-2"><Button asChild variant="ghost"><Link to="/"><ArrowLeft className="size-4" /><span className="hidden sm:inline">Inicio</span></Link></Button><AccountButton /><PhoneCartButton /></div>
      </div>
    </header>
    <section className="iphone-banner relative overflow-hidden border-b border-border">
      <img src={banner.url} alt="iPhone 16 Pro en sus cuatro acabados" className="iphone-banner-image absolute" fetchPriority="high" />
      <div className="iphone-banner-shade absolute inset-0" />
      <div className="relative mx-auto flex min-h-[360px] max-w-7xl flex-col justify-center px-5 py-12 md:min-h-[420px] md:px-10">
        <p className="mb-4 flex items-center gap-2 text-xs font-semibold text-primary"><span className="h-px w-7 bg-primary" /> ANALOGIXTECH / APPLE</p>
        <h1 className="font-display text-5xl md:text-7xl">iPhone</h1>
        <div className="mt-5 min-h-20 max-w-md"><p key={phrase} aria-live="polite" className="text-xl font-semibold leading-relaxed md:text-2xl">{(phrases[phrase] ?? "").split("").map((ch, i) => <span key={i} className="iphone-letter" style={{ animationDelay: `${i * 28}ms` }}>{ch === " " ? "\u00a0" : ch}</span>)}</p></div>
        <p className="mt-4 text-sm text-muted-foreground">SE · 11 · 12 · 13 · 14 · 15 · 16</p>
      </div>
    </section>
    <div className="mx-auto max-w-7xl px-5 md:px-10">
      <div className="flex items-center justify-between gap-3 py-6"><p className="text-sm text-muted-foreground"><Link to="/" className="hover:text-foreground">Inicio</Link><span className="mx-3">/</span><span className="text-foreground">iPhone</span></p><span className="text-xs text-muted-foreground">24 modelos</span></div>
      <IPhoneFilterBar items={iphones} filters={filters} onChange={f => { setFilters(f); if (Object.values(f).every(v => v === "")) setLine("all"); }} onPick={select} />
      <div className="flex flex-wrap gap-2 pt-6" aria-label="Líneas iPhone">{([{ id: "all", title: "Todos" }, ...iphoneLines] as const).map(l => <Button key={l.id} variant={line === l.id ? "default" : "outline"} aria-pressed={line === l.id} onClick={() => setLine(l.id)}>{l.id === "all" ? "Todos" : l.id === "base" ? "Estándar" : `iPhone ${l.id}`}</Button>)}</div>
      <section className="py-10 md:py-14" aria-labelledby="catalog-title">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3"><h2 id="catalog-title" className="font-display text-xl md:text-2xl">Todos los iPhone</h2><p aria-live="polite" className="text-sm text-muted-foreground">{results.length} {results.length === 1 ? "modelo encontrado" : "modelos encontrados"}</p></div>
        <div ref={grid} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{iphoneLines.map(group => { const items = regular.filter(phone => iphoneLine(phone) === group.id); return items.length > 0 && <div key={group.id} className="col-span-full"><div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4"><h3 className="font-display text-xl">{group.title}</h3><p className="text-xs text-muted-foreground">{group.note} · {items.length} {items.length === 1 ? "modelo" : "modelos"}</p></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map(phone => <IPhoneCard key={phone.id} phone={phone} onSelect={select} />)}</div></div>; })}</div>
        {results.length === 0 && <div className="py-16 text-center"><SearchEmpty /><h3 className="mt-4 text-lg font-semibold">No encontramos ese iPhone</h3><Button className="mt-5" variant="outline" onClick={() => { setFilters({ ...emptyFilters }); setLine("all"); }}>Limpiar filtros</Button></div>}
        <p className="mt-7 text-xs leading-6 text-muted-foreground">Colores y capacidades del fabricante. Precios y descuentos por confirmar con la tienda.</p>
      </section>
    </div>
    <section className="border-y border-border bg-secondary/25"><div className="mx-auto max-w-7xl px-5 py-14 md:px-10"><p className="mb-3 flex items-center gap-2 text-xs font-semibold text-primary"><Flame className="size-4" /> SELECCIÓN ESPECIAL</p><h2 className="font-display text-2xl">Ofertas iPhone</h2>{offers.length ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{offers.map(phone => <IPhoneCard key={phone.id} phone={phone} onSelect={select} />)}</div> : <p className="mt-6 text-sm text-muted-foreground">{iphones.some(isIPhoneOffer) ? "No hay ofertas que coincidan con tus filtros." : "Todavía no hay descuentos confirmados."}</p>}</div></section>
    <section className="mx-auto max-w-7xl px-5 py-14 md:px-10"><div className="flex items-center gap-3"><MessageSquare className="size-5 text-primary" /><h2 className="font-display text-xl md:text-2xl">Comentarios y valoraciones</h2></div><div className="mt-8 grid gap-5 md:grid-cols-3">{iphoneReviewExamples.map(review => <article key={review.id} className="rounded-lg border border-border bg-card p-5"><div className="flex gap-1" aria-label={`${review.rating} de 5 estrellas`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < review.rating ? "fill-primary text-primary" : "text-muted-foreground"}`} />)}</div><h3 className="mt-4 font-semibold">{review.model}</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">“{review.text}”</p><p className="mt-5 text-sm font-medium">{review.author}</p></article>)}</div></section>
    <footer className="border-t border-border px-5 py-8"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5"><Link to="/" aria-label="AnalogixTech — inicio"><BrandLogo className="w-40" loading="lazy" /></Link><p className="text-xs text-muted-foreground">© 2026 AnalogixTech</p></div></footer>
    <Dialog open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="max-h-[90svh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-lg p-0">{selected && <div className="grid md:grid-cols-2"><div className="flex min-h-60 items-center bg-card p-8"><img src={selected.image ?? ""} alt={selected.name} className="max-h-96 w-full object-contain" /></div><div className="space-y-5 p-6 md:p-8"><p className="text-xs text-primary">APPLE</p><DialogTitle className="font-display text-2xl leading-normal">{selected.name}</DialogTitle><DialogDescription>{[selected.chip, selected.screen ? `Pantalla de ${selected.screen} pulgadas` : null, selected.fiveG === null ? null : selected.fiveG ? "Compatible con 5G" : "Compatible con 4G"].filter(Boolean).join(" · ")}</DialogDescription><p className="text-lg font-semibold">{selected.price === null ? "Precio por confirmar" : formatPrice(storagePrice(selected, storage).price ?? selected.price)}</p>{isIPhoneOffer(selected) && <p className="text-sm text-primary"><Flame className="mr-1 inline size-4" /> Oferta · Antes <span className="line-through">{selected.oldPrice === null ? "" : formatPrice(storagePrice(selected, storage).oldPrice ?? 0)}</span></p>}<div><p className="mb-2 text-xs text-muted-foreground">COLOR DEL FABRICANTE</p><div className="flex flex-wrap gap-2">{selected.colors.map(c => <Button size="sm" variant={color === c ? "default" : "outline"} onClick={() => setColor(c)} aria-pressed={color === c} key={c}>{color === c && <Check className="size-3" />}{c}</Button>)}</div></div><div><p className="mb-2 text-xs text-muted-foreground">ALMACENAMIENTO</p><div className="flex flex-wrap gap-2">{selected.storage.map(s => <Button size="sm" key={s} variant={storage === String(s) ? "default" : "outline"} aria-pressed={storage === String(s)} onClick={() => setStorage(String(s))}>{s === 1024 ? "1 TB" : `${s} GB`}</Button>)}</div></div><StockBadge id={selected.id} /><Button size="lg" className="w-full" disabled={selected.price === null || getStock(selected.id) === 0} onClick={() => { add(selected, color, storage); setSelected(null); }}><ShoppingCart /> Añadir al carrito</Button><p className="text-xs leading-5 text-muted-foreground">Precio por confirmar con la tienda</p>{selected.source && <Button asChild variant="outline"><a href={selected.source} target="_blank" rel="noopener noreferrer">Especificaciones de Apple <ArrowUpRight className="size-4" /></a></Button>}</div></div>}</DialogContent></Dialog>
  </main>;
}
function SearchEmpty() { return <Smartphone className="mx-auto size-10 text-muted-foreground" />; }