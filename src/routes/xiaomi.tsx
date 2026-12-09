import { createFileRoute, Link } from "@tanstack/react-router";
import { formatPrice } from "@/lib/currency";
import { storagePrice } from "@/lib/storage-pricing";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Flame, MessageSquare, Smartphone, Check, Star, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { IPhoneCard } from "@/components/iphone-card";
import { IPhoneFilterBar } from "@/components/iphone-filter-bar";
import { xiaomiPhones as baseXiaomiPhones } from "@/lib/xiaomi-catalog";
import { getStock, useCatalogItems } from "@/lib/admin-store";
import { filterXiaomi, type XiaomiSeries } from "@/lib/xiaomi-filters";
import { emptyFilters, isIPhoneOffer, type IPhone } from "@/lib/iphone-filters";
import { xiaomiReviews } from "@/lib/xiaomi-reviews";
import bannerImage from "@/assets/redmi.png";
import { BrandLogo } from "@/components/brand-logo";
import { PhoneCartButton, usePhoneCart } from "@/components/phone-cart";
import { StockBadge } from "@/components/stock-badge";
import { AccountButton } from "@/components/account-button";
const banner = { url: bannerImage };

const phrases = ["Los mejores precios todos los días", "Ofertas increíbles", "Xiaomi y Redmi de la mejor calidad"];
export const Route = createFileRoute("/xiaomi")({
  head: () => ({ meta: [
    { title: "Xiaomi y Redmi — 24 modelos | AnalogixTech" },
    { name: "description", content: "Explora 24 modelos Xiaomi y Redmi en AnalogixTech: Xiaomi, Redmi Note y Redmi, con búsqueda por modelo." },
    { property: "og:title", content: "Catálogo Xiaomi y Redmi | AnalogixTech" },
    { property: "og:description", content: "Elige entre Xiaomi, Redmi Note y Redmi: 24 modelos con filtros." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: XiaomiPage,
});

function XiaomiPage() {
  // Catálogo con los precios, ofertas y productos que el administrador cambió desde /admin.
  const xiaomiPhones = useCatalogItems("xiaomi", baseXiaomiPhones);
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [series, setSeries] = useState<XiaomiSeries | "all">("all");
  const [phrase, setPhrase] = useState(0);
  const [selected, setSelected] = useState<IPhone | null>(null);
  const [color, setColor] = useState("");
  const [storage, setStorage] = useState("");
  const { add } = usePhoneCart();
  const grid = useRef<HTMLDivElement>(null);
  const results = useMemo(() => filterXiaomi(xiaomiPhones, filters, series), [filters, series]);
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
      <img src={banner.url} alt="Xiaomi Redmi" className="iphone-banner-image absolute" fetchPriority="high" />
      <div className="iphone-banner-shade absolute inset-0" />
      <div className="relative mx-auto flex min-h-[360px] max-w-7xl flex-col justify-center px-5 py-12 md:min-h-[420px] md:px-10">
        <p className="mb-4 flex items-center gap-2 text-xs font-semibold text-primary"><span className="h-px w-7 bg-primary" /> ANALOGIXTECH / XIAOMI</p>
        <h1 className="font-display text-5xl md:text-7xl">Xiaomi<br /><span className="text-3xl md:text-5xl">& Redmi</span></h1>
        <div className="mt-5 min-h-20 max-w-md"><p key={phrase} aria-live="polite" className="text-xl font-semibold leading-relaxed md:text-2xl">{(phrases[phrase] ?? "").split("").map((ch, i) => <span key={i} className="iphone-letter" style={{ animationDelay: `${i * 28}ms` }}>{ch === " " ? "\u00a0" : ch}</span>)}</p></div>
        <p className="mt-4 text-sm text-muted-foreground">XIAOMI · REDMI NOTE · REDMI</p>
      </div>
    </section>
    <div className="mx-auto max-w-7xl px-5 md:px-10">
      <div className="flex items-center justify-between gap-3 py-6"><p className="text-sm text-muted-foreground"><Link to="/" className="hover:text-foreground">Inicio</Link><span className="mx-3">/</span><span className="text-foreground">Xiaomi</span></p><span className="text-xs text-muted-foreground">24 modelos</span></div>
      <IPhoneFilterBar category="Xiaomi" items={xiaomiPhones} filters={filters} onChange={f => { setFilters(f); if (Object.values(f).every(v => v === "")) setSeries("all"); }} onPick={select} />
      <div className="flex flex-wrap gap-2 pt-6" aria-label="Series Xiaomi">{(["all", "Xiaomi", "Redmi Note", "Redmi"] as const).map(value => <Button key={value} variant={series === value ? "default" : "outline"} aria-pressed={series === value} onClick={() => setSeries(value)}>{value === "all" ? "Todos" : value}</Button>)}</div>
      <section className="py-10 md:py-14" aria-labelledby="catalog-title">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3"><h2 id="catalog-title" className="font-display text-xl md:text-2xl">Todos los Xiaomi y Redmi</h2><p aria-live="polite" className="text-sm text-muted-foreground">{results.length} {results.length === 1 ? "modelo encontrado" : "modelos encontrados"}</p></div>
        <div ref={grid} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{(["Xiaomi", "Redmi Note", "Redmi"] as const).map(group => { const items = regular.filter(phone => phone.series === group); return items.length > 0 && <div key={group} className="col-span-full"><div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4"><h3 className="font-display text-xl">{group}</h3><p className="text-xs text-muted-foreground">{group === "Xiaomi" ? "Gama alta" : group === "Redmi Note" ? "Gama media" : "Gama de entrada"} · {items.length} modelos</p></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map(phone => <IPhoneCard brand="XIAOMI" key={phone.id} phone={phone} onSelect={select} />)}</div></div>; })}</div>
        {results.length === 0 && <div className="py-16 text-center"><SearchEmpty /><h3 className="mt-4 text-lg font-semibold">No encontramos ese modelo</h3><Button className="mt-5" variant="outline" onClick={() => { setFilters({ ...emptyFilters }); setSeries("all"); }}>Limpiar filtros</Button></div>}
        <p className="mt-7 text-xs leading-6 text-muted-foreground">Precios, colores, almacenamiento y disponibilidad por confirmar con la tienda.</p>
      </section>
    </div>
    <section className="border-y border-border bg-secondary/25"><div className="mx-auto max-w-7xl px-5 py-14 md:px-10"><p className="mb-3 flex items-center gap-2 text-xs font-semibold text-primary"><Flame className="size-4" /> SELECCIÓN ESPECIAL</p><h2 className="font-display text-2xl">Ofertas Xiaomi</h2>{offers.length ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{offers.map(phone => <IPhoneCard brand="XIAOMI" key={phone.id} phone={phone} onSelect={select} />)}</div> : <p className="mt-6 text-sm text-muted-foreground">{xiaomiPhones.some(isIPhoneOffer) ? "No hay ofertas que coincidan con tus filtros." : "Todavía no hay descuentos confirmados."}</p>}</div></section>
    <section className="mx-auto max-w-7xl px-5 py-14 md:px-10"><div className="flex items-center gap-3"><MessageSquare className="size-5 text-primary" /><h2 className="font-display text-xl md:text-2xl">Comentarios y valoraciones</h2></div><div className="mt-8 grid gap-5 md:grid-cols-3">{xiaomiReviews.map(review => <article key={review.id} className="rounded-lg border border-border bg-card p-5"><div className="flex gap-1" aria-label={`${review.rating} de 5 estrellas`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < review.rating ? "fill-primary text-primary" : "text-muted-foreground"}`} />)}</div><h3 className="mt-4 font-semibold">{review.model}</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">“{review.text}”</p><p className="mt-5 text-sm font-medium">{review.author}</p></article>)}</div></section>
    <footer className="border-t border-border px-5 py-8"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5"><Link to="/" aria-label="AnalogixTech — inicio"><BrandLogo className="w-40" loading="lazy" /></Link><p className="text-xs text-muted-foreground">© 2026 AnalogixTech</p></div></footer>
    <Dialog open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="max-h-[90svh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-lg p-0">{selected && <div className="grid md:grid-cols-2"><div className="flex min-h-60 items-center bg-card p-8">{selected.image ? <img src={selected.image} alt={selected.name} className="max-h-96 w-full object-contain" /> : <Smartphone className="mx-auto size-32 text-muted-foreground" />}</div><div className="space-y-5 p-6 md:p-8"><p className="text-xs text-primary">XIAOMI</p><DialogTitle className="font-display text-2xl leading-normal">{selected.name}</DialogTitle><DialogDescription>{[selected.chip, selected.screen ? `Pantalla de ${selected.screen} pulgadas` : null, selected.fiveG === null ? null : selected.fiveG ? "Compatible con 5G" : "Compatible con 4G"].filter(Boolean).join(" · ")}</DialogDescription>{selected.description && <p className="text-sm leading-6 text-muted-foreground">{selected.description}</p>}<p className="text-lg font-semibold">{selected.price === null ? "Precio por confirmar" : formatPrice(storagePrice(selected, storage).price ?? selected.price)}</p>{isIPhoneOffer(selected) && <p className="text-sm text-primary"><Flame className="mr-1 inline size-4" /> Oferta · Antes <span className="line-through">{selected.oldPrice === null ? "" : formatPrice(storagePrice(selected, storage).oldPrice ?? 0)}</span></p>}{selected.colors.length > 0 && <div><p className="mb-2 text-xs text-muted-foreground">COLOR DEL FABRICANTE</p><div className="flex flex-wrap gap-2">{selected.colors.map(c => <Button size="sm" variant={color === c ? "default" : "outline"} onClick={() => setColor(c)} aria-pressed={color === c} key={c}>{color === c && <Check className="size-3" />}{c}</Button>)}</div></div>}{selected.storage.length > 0 && <div><p className="mb-2 text-xs text-muted-foreground">ALMACENAMIENTO</p><div className="flex flex-wrap gap-2">{selected.storage.map(s => <Button size="sm" key={s} variant={storage === String(s) ? "default" : "outline"} aria-pressed={storage === String(s)} onClick={() => setStorage(String(s))}>{s === 1024 ? "1 TB" : `${s} GB`}</Button>)}</div></div>}<StockBadge id={selected.id} /><Button size="lg" className="w-full" disabled={selected.price === null || getStock(selected.id) === 0} onClick={() => { add(selected, color, storage); setSelected(null); }}><ShoppingCart /> Añadir al carrito</Button><p className="text-xs leading-5 text-muted-foreground">Precio por confirmar con la tienda</p>{selected.source && <Button asChild variant="outline"><a href={selected.source} target="_blank" rel="noopener noreferrer">Ver ficha del modelo <ArrowUpRight className="size-4" /></a></Button>}</div></div>}</DialogContent></Dialog>
  </main>;
}
function SearchEmpty() { return <Smartphone className="mx-auto size-10 text-muted-foreground" />; }