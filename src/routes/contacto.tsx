import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Clock, Facebook, Instagram, Mail, MapPin, MessageCircle, Navigation, Phone, Send, ShieldCheck, Store, Truck } from "lucide-react";
import { AccountButton } from "@/components/account-button";
import { BrandLogo } from "@/components/brand-logo";
import { PhoneCartButton } from "@/components/phone-cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { mapsEmbedUrl, mapsLinkUrl, phoneDigits, useStoreInfo } from "@/lib/store-info";

export const Route = createFileRoute("/contacto")({
  head: () => ({ meta: [
    { title: "Quiénes somos y contacto | AnalogixTech" },
    { name: "description", content: "Conoce AnalogixTech, dónde estamos, nuestro horario y cómo contactarnos." },
    { property: "og:title", content: "Quiénes somos y contacto | AnalogixTech" },
  ] }),
  component: ContactPage,
});

function ContactPage() {
  const info = useStoreInfo();
  const [nombre, setNombre] = useState("");
  const [mensaje, setMensaje] = useState("");
  const wa = phoneDigits(info.whatsapp);
  const canWrite = !!wa || !!info.email;

  function send() {
    const text = `Hola ${info.name}, soy ${nombre.trim() || "un cliente"}. ${mensaje.trim()}`;
    const url = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : `mailto:${info.email}?subject=${encodeURIComponent(`Consulta de ${nombre.trim() || "cliente"}`)}&body=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  const channels = [
    wa && { icon: MessageCircle, label: "WhatsApp", value: info.whatsapp, href: `https://wa.me/${wa}` },
    info.phone && { icon: Phone, label: "Teléfono", value: info.phone, href: `tel:+${phoneDigits(info.phone)}` },
    info.email && { icon: Mail, label: "Correo", value: info.email, href: `mailto:${info.email}` },
    info.instagram && { icon: Instagram, label: "Instagram", value: info.instagram, href: info.instagram.startsWith("http") ? info.instagram : `https://instagram.com/${info.instagram.replace(/^@/, "")}` },
    info.facebook && { icon: Facebook, label: "Facebook", value: info.facebook, href: info.facebook.startsWith("http") ? info.facebook : `https://facebook.com/${info.facebook}` },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href: string }[];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/50 bg-background/90 px-5 py-4 backdrop-blur-md md:px-10">
        <Link to="/" aria-label="AnalogixTech — inicio"><BrandLogo className="h-9 w-auto md:h-11" /></Link>
        <div className="flex items-center gap-1">
          <Button asChild variant="ghost"><Link to="/"><ArrowLeft className="size-4" /><span className="hidden sm:inline">Inicio</span></Link></Button>
          <AccountButton /><PhoneCartButton />
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-14 md:px-10">
        <p className="text-sm font-semibold text-primary">QUIÉNES SOMOS</p>
        <h1 className="font-display mt-2 text-4xl md:text-6xl">{info.name}</h1>
        <div className="mt-6 max-w-3xl space-y-4 text-lg leading-8 text-muted-foreground">
          {info.about.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Compra con confianza", text: "Precios en pesos dominicanos y pago con tarjeta o contra entrega." },
            { icon: Truck, title: "Envío a todo el país", text: "Te lo llevamos a domicilio a cualquier provincia." },
            { icon: Store, title: "Recoge en tienda", text: "Sin costo de envío: avisamos cuando tu pedido esté listo." },
          ].map(c => (
            <div key={c.title} className="rounded-xl border border-border bg-card p-5">
              <c.icon className="size-6 text-primary" /><h2 className="mt-3 text-lg font-semibold">{c.title}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-secondary/25">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-14 md:grid-cols-2 md:px-10">
          <div>
            <p className="text-sm font-semibold text-primary">VISÍTANOS</p>
            <h2 className="font-display mt-2 text-3xl">Nuestra tienda</h2>
            <p className="mt-6 flex gap-3 text-base"><MapPin className="mt-1 size-5 shrink-0 text-primary" /><span>{info.address}</span></p>
            <div className="mt-4 flex gap-3 text-base"><Clock className="mt-1 size-5 shrink-0 text-primary" /><div>{info.hours.split("\n").map((l, i) => <p key={i}>{l}</p>)}</div></div>
            <Button asChild className="mt-6"><a href={mapsLinkUrl(info.address)} target="_blank" rel="noopener noreferrer"><Navigation /> Cómo llegar</a></Button>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <iframe title={`Mapa: ${info.address}`} src={mapsEmbedUrl(info.address)} className="h-72 w-full md:h-full md:min-h-72" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-14 md:px-10">
        <p className="text-sm font-semibold text-primary">CONTÁCTANOS</p>
        <h2 className="font-display mt-2 text-3xl">Escríbenos o llámanos</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div className="space-y-3">
            {channels.length === 0 && <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Pronto publicaremos nuestros datos de contacto. Mientras tanto, visítanos en la tienda.</p>}
            {channels.map(c => (
              <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/60">
                <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><c.icon className="size-5" /></span>
                <span><span className="block text-xs text-muted-foreground">{c.label}</span><span className="font-medium">{c.value}</span></span>
              </a>
            ))}
          </div>
          {canWrite && (
            <div className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div><Label htmlFor="ct-nombre">Tu nombre</Label><Input id="ct-nombre" className="mt-2" value={nombre} onChange={e => setNombre(e.target.value)} /></div>
              <div><Label htmlFor="ct-msg">Mensaje</Label><Textarea id="ct-msg" className="mt-2" rows={4} value={mensaje} onChange={e => setMensaje(e.target.value)} placeholder="¿Qué producto te interesa?" /></div>
              <Button onClick={send} disabled={mensaje.trim().length < 3} className="w-full"><Send /> {wa ? "Enviar por WhatsApp" : "Enviar por correo"}</Button>
            </div>
          )}
        </div>
      </section>

      <footer className="border-t border-border px-8 py-8 text-center text-sm text-muted-foreground">© 2026 {info.name} · Todos los derechos reservados</footer>
    </main>
  );
}
