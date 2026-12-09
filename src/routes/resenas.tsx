import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, KeyRound, Lock, MessageSquare, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BrandLogo } from "@/components/brand-logo";
import { AccountButton } from "@/components/account-button";
import { PhoneCartButton } from "@/components/phone-cart";
import { ReviewsCarousel, type ReviewCard } from "@/components/reviews-carousel";
import { useAccount } from "@/lib/account";
import { REVIEW_MAX, REVIEW_MIN, checkPurchaseCode, deleteReview, normalizeCode, publicAuthor, submitReview, useCustomerReviews } from "@/lib/community-reviews";
import { homeReviews } from "@/lib/reviews";

export const Route = createFileRoute("/resenas")({
  head: () => ({ meta: [
    { title: "Reseñas de clientes | AnalogixTech" },
    { name: "description", content: "Lee las opiniones de nuestros clientes y comparte la tuya con el código de tu compra en AnalogixTech." },
    { property: "og:title", content: "Reseñas de clientes | AnalogixTech" },
    { property: "og:type", content: "website" },
  ] }),
  component: ResenasPage,
});

function ResenasPage() {
  const { user } = useAccount();
  const customer = useCustomerReviews();
  const cards = useMemo<ReviewCard[]>(() => [
    ...customer.map(r => ({ id: r.id, model: r.product, author: r.author, rating: r.rating, text: r.text, verified: true })),
    ...homeReviews,
  ], [customer]);
  const average = cards.reduce((n, r) => n + r.rating, 0) / Math.max(cards.length, 1);

  return <main className="min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-10">
        <Link to="/" aria-label="AnalogixTech — volver al inicio"><BrandLogo className="h-auto w-44 md:w-60" /></Link>
        <div className="flex items-center gap-2"><Button asChild variant="ghost"><Link to="/"><ArrowLeft className="size-4" /><span className="hidden sm:inline">Inicio</span></Link></Button><AccountButton /><PhoneCartButton /></div>
      </div>
    </header>

    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80" style={{ background: "radial-gradient(60% 100% at 50% 0%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%)" }} />
      <div className="relative mx-auto max-w-7xl px-5 py-12 md:px-10 md:py-16">
        <p className="mb-4 flex items-center gap-2 text-xs font-semibold text-primary"><span className="h-px w-7 bg-primary" /> ANALOGIXTECH / RESEÑAS</p>
        <h1 className="font-display text-4xl md:text-6xl">Reseñas de clientes</h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground md:text-base">Cuéntanos qué tal te fue con tu compra. Solo los clientes con un código de compra pueden dejar su reseña.</p>
        <p className="mt-6 flex items-center gap-2 text-sm"><Star className="size-5 fill-primary text-primary" /><span className="font-semibold">{average.toFixed(1)}</span><span className="text-muted-foreground">· {cards.length} {cards.length === 1 ? "reseña" : "reseñas"}</span></p>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-5 py-14 md:px-10" aria-labelledby="lo-que-dicen">
      <div className="mb-8 flex items-center gap-3"><MessageSquare className="size-5 text-primary" /><h2 id="lo-que-dicen" className="font-display text-xl md:text-2xl">Lo que dicen nuestros clientes</h2></div>
      <ReviewsCarousel reviews={cards} />
    </section>

    <section className="border-t border-border bg-secondary/25" aria-labelledby="escribir">
      <div className="mx-auto max-w-3xl px-5 py-14 md:px-10">
        <h2 id="escribir" className="font-display text-xl md:text-2xl">Escribe tu reseña</h2>
        {user ? <ReviewForm account={user.id} email={user.correo} name={user.profile.nombre} /> : <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-center md:p-8">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/12 text-primary"><Lock className="size-5" /></span>
          <h3 className="mt-4 font-semibold">Inicia sesión para dejar tu reseña</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Necesitas tu cuenta y el código de tu compra (empieza con AX-). Lo ves al confirmar tu pedido.</p>
          <Button asChild className="mt-6"><Link to="/cuenta">Iniciar sesión</Link></Button>
        </div>}
      </div>
    </section>

    <footer className="border-t border-border px-5 py-8"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5"><Link to="/" aria-label="AnalogixTech — inicio"><BrandLogo className="w-40" loading="lazy" /></Link><p className="text-xs text-muted-foreground">© 2026 AnalogixTech</p></div></footer>
  </main>;
}

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const labels = ["Malo", "Regular", "Bueno", "Muy bueno", "Excelente"];
  return <div>
    <div role="radiogroup" aria-label="Calificación" className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`} onClick={() => onChange(n)} className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <Star className={`size-8 ${n <= value ? "fill-primary text-primary" : "text-muted-foreground"}`} />
    </button>)}</div>
    <p className="mt-1 h-5 text-xs text-muted-foreground" aria-live="polite">{value ? labels[value - 1] : "Toca una estrella"}</p>
  </div>;
}

function ReviewForm({ account, email, name }: { account: string; email: string; name: string }) {
  const [code, setCode] = useState("");
  const [verified, setVerified] = useState<{ code: string; products: string[] } | null>(null);
  const [error, setError] = useState("");
  const [product, setProduct] = useState("");
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const mine = useCustomerReviews().filter(r => r.account === account);

  const [busy, setBusy] = useState(false);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await checkPurchaseCode(code);
    setBusy(false);
    if (!r.ok) { setError(r.error); setVerified(null); return; }
    setError(""); setVerified({ code: r.code, products: r.products }); setProduct(r.products[0] ?? ""); setCode(r.code);
  }
  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!verified) return;
    if (!rating) { setError("Elige de 1 a 5 estrellas."); return; }
    setBusy(true);
    const r = await submitReview({ code: verified.code, product, rating, text });
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    toast.success("¡Gracias! Tu reseña ya está publicada");
    setError(""); setVerified(null); setCode(""); setRating(0); setText(""); setProduct("");
  }

  return <div className="mt-6 space-y-6">
    <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
      <form onSubmit={verify} noValidate>
        <p className="text-xs font-semibold tracking-wide text-primary">1 · CÓDIGO DE COMPRA</p>
        <Label htmlFor="rv-code" className="mt-4 block text-sm">Escribe el código que recibiste al comprar</Label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1"><KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden /><Input id="rv-code" className="h-12 bg-background pl-10 font-mono uppercase tracking-wider" placeholder="AX-12345678" autoComplete="off" value={code} onChange={e => { setCode(e.target.value); setVerified(null); setError(""); }} /></div>
          <Button type="submit" size="lg" className="h-12" disabled={!code.trim() || busy}>Verificar código</Button>
        </div>
        {verified && <p className="mt-3 flex items-center gap-2 text-sm text-emerald-500" role="status"><BadgeCheck className="size-4" /> Código válido: {normalizeCode(verified.code)}</p>}
      </form>
      {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
    </div>

    {verified && <form onSubmit={publish} noValidate className="space-y-6 rounded-2xl border border-border bg-card p-5 md:p-7">
      <p className="text-xs font-semibold tracking-wide text-primary">2 · TU OPINIÓN</p>
      <div>
        <Label htmlFor="rv-prod">Producto</Label>
        <Select value={product} onValueChange={setProduct}><SelectTrigger id="rv-prod" className="mt-2 h-12 w-full bg-background"><SelectValue placeholder="Elige un producto" /></SelectTrigger><SelectContent>{verified.products.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
      </div>
      <div><Label>Calificación</Label><div className="mt-2"><StarInput value={rating} onChange={setRating} /></div></div>
      <div>
        <Label htmlFor="rv-text">Tu reseña</Label>
        <Textarea id="rv-text" className="mt-2 min-h-32 bg-background" maxLength={REVIEW_MAX} placeholder="¿Qué te pareció el producto y la atención?" value={text} onChange={e => setText(e.target.value)} />
        <p className="mt-1.5 text-right text-xs text-muted-foreground">{text.length}/{REVIEW_MAX} · mínimo {REVIEW_MIN}</p>
      </div>
      <p className="text-xs text-muted-foreground">Se publicará como <strong className="text-foreground">{publicAuthor(name || email.split("@")[0] || "")}</strong> con la etiqueta «Compra verificada».</p>
      <Button type="submit" size="lg" className="w-full sm:w-auto">Publicar reseña</Button>
    </form>}

    {mine.length > 0 && <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
      <h3 className="font-display text-lg">Mis reseñas</h3>
      <ul className="mt-4 divide-y divide-border">{mine.map(r => <li key={r.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
        <div><p className="flex items-center gap-2 text-sm font-semibold">{r.product}<span className="flex" aria-label={`${r.rating} de 5 estrellas`}>{Array.from({ length: r.rating }, (_, i) => <Star key={i} className="size-3 fill-primary text-primary" />)}</span></p><p className="mt-1 text-sm text-muted-foreground">“{r.text}”</p></div>
        <Button type="button" variant="outline" size="icon" aria-label={`Eliminar mi reseña de ${r.product}`} onClick={() => { deleteReview(r.id); toast.info("Reseña eliminada"); }}><Trash2 /></Button>
      </li>)}</ul>
    </div>}
  </div>;
}
