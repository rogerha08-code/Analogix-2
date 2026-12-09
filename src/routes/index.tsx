import { PhoneCartButton, usePhoneCart } from "@/components/phone-cart";
import { AccountButton } from "@/components/account-button";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Flame, ArrowRight, ShoppingCart, Trash2, Plus, Minus, X, Star,
  Smartphone, Tablet, Watch, Headphones, Gamepad2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProductCard } from "@/components/product-card";
import { products, formatPrice, type Product } from "@/lib/catalog";
import { homeReviews } from "@/lib/reviews";
import { ReviewsCarousel, type ReviewCard } from "@/components/reviews-carousel";
import { useCustomerReviews } from "@/lib/community-reviews";
import { homeOffers } from "@/lib/home-offers";
import { adminOfferProducts, stockOf, useAdminData, useCatalogItems } from "@/lib/admin-store";
import { StockBadge } from "@/components/stock-badge";
import { homeStorage } from "@/lib/home-storage";
import { useStoreInfo } from "@/lib/store-info";
import { storageLabel, storagePrice } from "@/lib/storage-pricing";
import { BrandLogo } from "@/components/brand-logo";
import phone1 from "@/assets/phone1.jpg";
import phone2 from "@/assets/phone2.jpg";
import phone1Light from "@/assets/phone1-light.jpg";
import phone2Light from "@/assets/phone2-light.jpg";
import phone3 from "@/assets/phone3.jpg";

const BRAND = "AnalogixTech";

type Slide = { image?: string; imageLight?: string; product?: Product | undefined; tag: string; title: string; subtitle: string; href: string; cta: string };

const slides: Slide[] = [
  { image: phone1, imageLight: phone1Light, tag: "PRÓXIMAMENTE", title: "El próximo iPhone", subtitle: "Sé de los primeros en tenerlo. Apártalo hoy en AnalogixTech.", href: "#productos", cta: "Ver productos" },
  { image: phone2, imageLight: phone2Light, tag: "NUEVO", title: "Galaxy S24", subtitle: "Galaxy AI ya llegó. Descubre la nueva generación de Samsung.", href: "#productos", cta: "Ver productos" },
  { image: phone3, tag: "HOT SALE", title: "Ofertas de la semana", subtitle: "Descuentos en Samsung e iPhone por tiempo limitado.", href: "#ofertas", cta: "Ver ofertas" },
  { product: homeOffers.find((p) => p.id === "offer-iphone-15"), tag: "OFERTA", title: "iPhone 15 en oferta", subtitle: `Baja de ${formatPrice(829)} a ${formatPrice(749)}. Aprovecha antes que se acabe.`, href: "#ofertas", cta: "Ver ofertas" },
  { product: homeOffers.find((p) => p.id === "offer-galaxy-a25"), tag: "DESCUENTOS", title: `Hasta -${Math.max(...homeOffers.map((p) => (p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0)))}% de descuento`, subtitle: "Samsung Galaxy e iPhone con precios rebajados por tiempo limitado.", href: "#ofertas", cta: "Ver ofertas" },
];

const categories = [
  { name: "iPhone", icon: Smartphone },
  { name: "Samsung", icon: Smartphone },
  { name: "Xiaomi", icon: Smartphone },
  { name: "Android", icon: Smartphone },
  { name: "Tablets", icon: Tablet },
  { name: "Relojes inteligentes", icon: Watch },
  { name: "Audífonos", icon: Headphones },
  { name: "Consolas", icon: Gamepad2 },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AnalogixTech — Celulares premium" },
      { name: "description", content: "Explora celulares Redmi Note, POCO, Samsung Galaxy e iPhone en AnalogixTech, con destacados y ofertas." },
      { property: "og:title", content: "AnalogixTech — Celulares premium" },
      { property: "og:description", content: "Explora celulares Redmi Note, POCO, Samsung Galaxy e iPhone en AnalogixTech, con destacados y ofertas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const withStorage = (p: Product): Product => ({ ...p, storage: p.storage ?? homeStorage(p.name) });

function Index() {
  // Productos y ofertas con los cambios del administrador (precios, ofertas nuevas, productos ocultos).
  const adminData = useAdminData();
  const rawProducts = useCatalogItems("inicio", products, false);
  const shownProducts = useMemo(() => rawProducts.map(withStorage), [rawProducts]);
  const baseOffers = useCatalogItems("inicio", homeOffers, false);
  const shownOffers = useMemo(
    () => [
      ...baseOffers.filter((p) => p.oldPrice !== null && p.oldPrice > p.price),
      ...adminOfferProducts(adminData).filter((a) => !homeOffers.some((h) => `admin-${h.id}` === a.id)),
    ].map(withStorage),
    [baseOffers, adminData],
  );
  const storeInfo = useStoreInfo();
  const customerReviews = useCustomerReviews();
  const allReviews: ReviewCard[] = [...customerReviews.map((r) => ({ id: r.id, model: r.product, author: r.author, rating: r.rating, text: r.text, verified: true })), ...homeReviews];
  const [intro, setIntro] = useState(true);
  const [i, setI] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [detailColor, setDetailColor] = useState<string | null>(null);
  const [detailStorage, setDetailStorage] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 1800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (intro) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [intro]);

  useEffect(() => {
    setDetailQty(1);
    setDetailColor(null);
    setDetailStorage(selected ? String((selected.storage ?? homeStorage(selected.name))[0] ?? "") : "");
  }, [selected]);

  const { addItem } = usePhoneCart();
  // El precio depende del almacenamiento elegido (ver lib/storage-pricing.ts).
  const detailStorages = selected ? (selected.storage ?? homeStorage(selected.name)) : [];
  const detailPrice = selected ? storagePrice({ ...selected, storage: detailStorages }, detailStorage) : { price: 0, oldPrice: null };
  function addToCart(product: Product, qty: number, color: string, storage: string) {
    const price = storagePrice({ ...product, storage: product.storage ?? homeStorage(product.name) }, storage).price ?? product.price;
    addItem({ id: product.id, name: product.name, image: product.image, price, color, ...(storage ? { storage } : {}) }, qty);
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-border/50 bg-background/90 px-5 py-5 backdrop-blur-md md:px-10">
        <Link to="/" className="flex items-center gap-3" aria-label="AnalogixTech — inicio">
          <BrandLogo className="h-10 w-auto md:h-12" />
        </Link>
        <nav className="hidden gap-10 text-base font-medium text-muted-foreground md:flex">
          <a href="#productos" className="hover:text-foreground">Productos</a>
          <a href="#ofertas" className="hover:text-foreground">Ofertas</a>
          <a href="#comentarios" className="hover:text-foreground">Opiniones</a>
          <a href="#categorias" className="hover:text-foreground">Categorías</a>
          <Link to="/contacto" className="hover:text-foreground">Nosotros y contacto</Link>
        </nav>
        <div className="flex items-center gap-1"><AccountButton /><PhoneCartButton /></div>
      </header>

      <section id="inicio" className="relative h-[88svh] min-h-[560px] overflow-hidden">
        {slides.map((slide, idx) => (
          <div
            key={slide.title}
            className={`absolute inset-0 transition-opacity duration-1000 ${!intro && idx === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {slide.product ? (
              <>
                <div
                  className="absolute inset-0"
                  style={{ background: "radial-gradient(60% 85% at 72% 42%, color-mix(in oklab, var(--primary) 13%, transparent), transparent 72%)" }}
                />
                <img
                  src={slide.product.image}
                  alt={slide.product.name}
                  width="704"
                  height="944"
                  className="slide-photo absolute right-4 top-1/2 hidden -translate-y-1/2 sm:block lg:right-28"
                />
              </>
            ) : (
              <>
                <img src={slide.image} alt={slide.title} className={`slide-cover absolute inset-0 h-full w-full object-cover object-center ${slide.imageLight ? "theme-dark-only" : ""} ${!intro && idx === i ? "is-active" : ""}`} />
                {slide.imageLight && <img src={slide.imageLight} alt="" aria-hidden="true" className={`slide-cover theme-light-only absolute inset-0 h-full w-full object-cover object-center ${!intro && idx === i ? "is-active" : ""}`} />}
                <div className="hero-shade absolute inset-0 bg-gradient-to-r from-background via-background/70 to-background/20" />
              </>
            )}
            <div className="relative mx-auto flex h-full max-w-7xl items-center px-5 pt-24 md:px-12">
              <div className="max-w-xl">
                <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary bg-background/60 px-4 py-1.5 text-sm font-bold text-primary">
                  <Flame size={16} /> {slide.tag}
                </p>
                <h2 className="font-display text-4xl md:text-6xl" style={{ textShadow: "0 2px 24px var(--background)" }}>{slide.title}</h2>
                <p className="mt-4 text-lg text-muted-foreground md:text-xl" style={{ textShadow: "0 1px 12px var(--background)" }}>{slide.subtitle}</p>
                <div className="mt-8">
                  <Button size="lg" asChild>
                    <a href={slide.href}>{slide.cta} <ArrowRight /></a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}
        {!intro && (
          <div className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 gap-2">
            {slides.map((slide, idx) => (
              <Button
                key={slide.title}
                aria-label={`Diapositiva ${idx + 1}: ${slide.title}`}
                onClick={() => setI(idx)}
                variant="ghost"
                aria-pressed={idx === i}
                className="h-8 w-10 p-0 hover:bg-transparent"
              ><span className={`h-1 rounded-full transition-all ${idx === i ? "w-10 bg-primary" : "w-4 bg-foreground/25"}`} /></Button>
            ))}
          </div>
        )}

        <div
          className={`absolute inset-0 z-20 flex items-center justify-center bg-background transition-opacity duration-700 ${intro ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <div className="px-6 text-center">
            <BrandLogo className="intro-logo mx-auto w-64 md:w-[420px]" />
            <span className="mx-auto mt-8 block h-1 w-24 rounded-full bg-primary" aria-hidden />
          </div>
        </div>
      </section>

      <section id="productos" className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3"><span className="h-8 w-1 bg-primary" aria-hidden /><h2 className="font-display text-2xl md:text-4xl">Destacados</h2></div>
          <p className="text-sm text-muted-foreground">8 modelos · Encuentra el tuyo</p>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {shownProducts.map((p) => (
            <ProductCard key={p.id} product={p} onSelect={setSelected} />
          ))}
        </div>
      </section>

      <section id="ofertas" className="border-y border-border bg-secondary/25">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary"><Flame size={18} /> SELECCIÓN ESPECIAL</p><h2 className="font-display text-2xl md:text-4xl">Ofertas</h2></div>
            <span className="text-sm text-muted-foreground">{shownOffers.length} modelos con descuento · Por tiempo limitado</span>
          </div>
          <div className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {shownOffers.map((p) => <ProductCard key={p.id} product={p} offer onSelect={setSelected} />)}
          </div>
        </div>
      </section>

      <section id="comentarios" className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3"><span className="h-8 w-1 bg-primary" aria-hidden /><h2 className="font-display text-2xl md:text-4xl">Comentarios</h2></div>
          <p className="text-sm text-muted-foreground">Opiniones de clientes</p>
        </div>
        <div className="mt-12"><ReviewsCarousel reviews={allReviews} /></div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">¿Ya compraste con nosotros? Comparte tu opinión con el código de tu compra.</p>
          <Button asChild><Link to="/resenas"><Star /> Escribir mi reseña</Link></Button>
        </div>
      </section>

      <section id="categorias" className="border-t border-border bg-secondary/25">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-3"><span className="h-8 w-1 bg-primary" aria-hidden /><h2 className="font-display text-2xl md:text-4xl">Categorías</h2></div>
            <p className="text-sm text-muted-foreground">Encuentra por marca o tipo de producto</p>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((cat) => cat.name === "iPhone" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/iphones"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">iPhone</span></Link></Button>
            ) : cat.name === "Samsung" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/samsung"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">Samsung</span></Link></Button>
            ) : cat.name === "Xiaomi" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/xiaomi"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">Xiaomi</span></Link></Button>
            ) : cat.name === "Android" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/android"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">Android</span></Link></Button>
            ) : cat.name === "Relojes inteligentes" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/relojes"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">Relojes inteligentes</span></Link></Button>
            ) : cat.name === "Tablets" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/tablets"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">Tablets</span></Link></Button>
            ) : cat.name === "Consolas" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/consolas"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">Consolas</span></Link></Button>
            ) : cat.name === "Audífonos" ? (
              <Button key={cat.name} asChild variant="outline" className="h-auto flex-col gap-4 bg-card p-8 hover:border-primary"><Link to="/audifonos"><span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background"><cat.icon size={28} /></span><span className="text-sm font-semibold md:text-base">Audífonos</span></Link></Button>
            ) : (
              <Button variant="outline"
                key={cat.name}
                onClick={() => toast.info(`La sección de ${cat.name} estará disponible muy pronto`)}
                className="group flex h-auto flex-col items-center gap-4 rounded-lg border border-border bg-card p-8 transition-colors hover:border-primary hover:bg-secondary"
              >
                <span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-background transition-colors group-hover:border-primary group-hover:text-primary">
                  <cat.icon size={28} />
                </span>
                <span className="text-center text-sm font-semibold md:text-base">{cat.name}</span>
              </Button>
            ))}
          </div>
        </div>
      </section>

      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-4xl rounded-lg p-0">
          {selected && (
            <div className="grid sm:grid-cols-[1.1fr_1fr]">
              <div className="product-stage !h-80 sm:!h-auto sm:min-h-[480px]">
                <span className="product-platform" aria-hidden="true" />
                <img src={selected.image} alt={selected.name} className="product-photo !h-[300px] !w-auto sm:!h-[400px]" />
              </div>
              <div className="flex flex-col justify-center gap-4 p-6 sm:p-10">
                <p className="text-xs font-semibold text-muted-foreground">{selected.brand}</p>
                <DialogTitle className="font-display text-2xl md:text-3xl">{selected.name}</DialogTitle>
                <DialogDescription className="text-sm leading-6">{selected.description}</DialogDescription>
                <p className="flex items-baseline gap-3">
                  {detailPrice.oldPrice && <span className="text-lg text-muted-foreground line-through">{formatPrice(detailPrice.oldPrice)}</span>}
                  <span className="text-3xl font-bold text-primary">{formatPrice(detailPrice.price ?? selected.price)}</span>
                </p>
                <div>
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">COLOR</p>
                  <div className="flex flex-wrap gap-2">
                    {selected.colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => setDetailColor(color)}
                        aria-pressed={(detailColor ?? selected.colors[0]) === color}
                        className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${(detailColor ?? selected.colors[0]) === color ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:border-foreground/40"}`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
                {detailStorages.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-muted-foreground">ALMACENAMIENTO</p>
                    <div className="flex flex-wrap gap-2">
                      {detailStorages.map((gb) => (
                        <button
                          key={gb}
                          onClick={() => setDetailStorage(String(gb))}
                          aria-pressed={detailStorage === String(gb)}
                          className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${detailStorage === String(gb) ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:border-foreground/40"}`}
                        >
                          {storageLabel(gb)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">CANTIDAD</p>
                  <div className="flex items-center gap-3">
                    <Button variant="outline" size="icon" onClick={() => setDetailQty((q) => Math.max(1, q - 1))} aria-label="Quitar uno"><Minus size={14} /></Button>
                    <span className="w-8 text-center text-lg font-semibold">{detailQty}</span>
                    <Button variant="outline" size="icon" disabled={detailQty >= stockOf(selected.id, adminData)} onClick={() => setDetailQty((q) => Math.min(q + 1, stockOf(selected.id, adminData)))} aria-label="Añadir uno"><Plus size={14} /></Button>
                  </div>
                  <StockBadge id={selected.id} className="mt-3" />
                </div>
                <div className="mt-2 flex flex-col gap-3">
                  <Button size="lg" disabled={stockOf(selected.id, adminData) === 0} onClick={() => { addToCart(selected, detailQty, detailColor ?? selected.colors[0] ?? "Negro", detailStorage); setSelected(null); }}>
                    <ShoppingCart /> Añadir al carrito · {formatPrice((detailPrice.price ?? selected.price) * detailQty)}
                  </Button>
                  <Button variant="outline" onClick={() => setSelected(null)}>Volver al catálogo</Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>


      <footer id="contacto" className="border-t border-border px-8 py-10 text-center text-sm text-muted-foreground">
        <Link to="/" aria-label="AnalogixTech — volver al inicio"><BrandLogo className="mx-auto mb-5 h-8 w-auto" loading="lazy" /></Link>
        <p className="font-medium text-foreground">{storeInfo.address}</p>
        <p className="mt-1 whitespace-pre-line">{storeInfo.hours}</p>
        <p className="mt-3"><Link to="/contacto" className="font-medium text-primary hover:underline">Quiénes somos y cómo contactarnos</Link></p>
        <p className="mt-5">© 2026 {BRAND} · Todos los derechos reservados</p>
      </footer>
    </main>
  );
}
