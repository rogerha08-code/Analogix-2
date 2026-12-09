import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Banknote, CheckCircle2, CreditCard, Lock, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import type { PhoneCartItem } from "@/components/phone-cart";
import { toSavedCard, updateProfile, useAccount } from "@/lib/account";
import { formatDop, toDop } from "@/lib/currency";
import { findStockProblems } from "@/lib/admin-store";
import { placeOrder } from "@/lib/sales";
import { useStoreInfo } from "@/lib/store-info";

/* ---------- Datos ---------- */

// Provincias de República Dominicana con sus principales municipios.
export const LOCATIONS: Record<string, string[]> = {
  "Distrito Nacional": ["Santo Domingo de Guzmán"],
  "Santo Domingo": ["Santo Domingo Este", "Santo Domingo Oeste", "Santo Domingo Norte", "Boca Chica", "Los Alcarrizos", "Pedro Brand", "San Antonio de Guerra", "Guerra"],
  "Santiago": ["Santiago de los Caballeros", "Tamboril", "Licey al Medio", "Villa González", "Puñal", "Bisonó", "Jánico", "Sabana Iglesia"],
  "La Altagracia": ["Higüey", "Punta Cana (Verón)", "San Rafael del Yuma"],
  "La Romana": ["La Romana", "Guaymate", "Villa Hermosa"],
  "San Pedro de Macorís": ["San Pedro de Macorís", "Consuelo", "Quisqueya", "Ramón Santana", "San José de los Llanos", "Guayacanes"],
  "San Cristóbal": ["San Cristóbal", "Villa Altagracia", "Bajos de Haina", "Yaguate", "Sabana Grande de Palenque", "Nigua"],
  "Peravia": ["Baní", "Nizao"],
  "La Vega": ["La Vega", "Jarabacoa", "Constanza", "Jima Abajo"],
  "Puerto Plata": ["Puerto Plata", "Sosúa", "Cabarete", "Imbert", "Luperón", "Altamira"],
  "Duarte": ["San Francisco de Macorís", "Pimentel", "Castillo", "Villa Rivas"],
  "Espaillat": ["Moca", "Cayetano Germosén", "Gaspar Hernández", "Jamao al Norte"],
  "Hermanas Mirabal": ["Salcedo", "Tenares", "Villa Tapia"],
  "María Trinidad Sánchez": ["Nagua", "Cabrera", "Río San Juan", "El Factor"],
  "Samaná": ["Samaná", "Las Terrenas", "Sánchez"],
  "Monseñor Nouel": ["Bonao", "Maimón", "Piedra Blanca"],
  "Sánchez Ramírez": ["Cotuí", "Cevicos", "Fantino", "La Mata"],
  "Monte Plata": ["Monte Plata", "Bayaguana", "Sabana Grande de Boyá", "Yamasá", "Peralvillo"],
  "Hato Mayor": ["Hato Mayor del Rey", "Sabana de la Mar", "El Valle"],
  "El Seibo": ["El Seibo", "Miches"],
  "Valverde": ["Mao", "Esperanza", "Laguna Salada"],
  "Monte Cristi": ["Monte Cristi", "Guayubín", "Castañuela", "Villa Vásquez"],
  "Dajabón": ["Dajabón", "Loma de Cabrera", "Restauración", "Partido"],
  "Santiago Rodríguez": ["San Ignacio de Sabaneta", "Monción", "Villa Los Almácigos"],
  "San Juan": ["San Juan de la Maguana", "Las Matas de Farfán", "Bohechío", "El Cercado"],
  "Elías Piña": ["Comendador", "Bánica", "Hondo Valle"],
  "Azua": ["Azua de Compostela", "Las Yayas de Viajama", "Padre Las Casas", "Sabana Yegua"],
  "San José de Ocoa": ["San José de Ocoa", "Rancho Arriba", "Sabana Larga"],
  "Barahona": ["Barahona", "Vicente Noble", "Enriquillo", "Paraíso"],
  "Bahoruco": ["Neiba", "Galván", "Tamayo", "Villa Jaragua"],
  "Independencia": ["Jimaní", "Duvergé", "La Descubierta", "Postrer Río"],
  "Pedernales": ["Pedernales", "Oviedo"],
};
export const PROVINCES = Object.keys(LOCATIONS).sort((a, b) => a.localeCompare(b, "es"));

const FREE_SHIPPING_FROM = 0; // Pon un monto (ej. 30000) para activar envío gratis a partir de ese total. 0 = desactivado.

// Costo de envío (RD$). Cámbialo a tu gusto.
function shippingCost(province: string): number {
  if (!province) return 0;
  if (province === "Distrito Nacional" || province === "Santo Domingo") return 250;
  if (province === "San Pedro de Macorís") return 150;
  return 350;
}

// Todos los montos del pago están en pesos dominicanos (los precios base del catálogo se convierten con toDop).
const money = (n: number) => formatDop(n, 2);
const storageLabel = (s: string) => (!s ? "" : s === "1024" ? "1 TB" : `${s} GB`);

type Delivery = "domicilio" | "tienda";
type Payment = "tarjeta" | "contra-entrega";
type Errors = Partial<Record<"nombre" | "correo" | "telefono" | "direccion" | "provincia" | "municipio" | "tarjeta" | "titular" | "vence" | "cvv", string>>;

const CONFETTI = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2 + (i % 2) * 0.2;
  const dist = 110 + (i % 5) * 22;
  return {
    x: Math.round(Math.cos(angle) * dist),
    y: Math.round(Math.sin(angle) * dist),
    r: (i * 47) % 360,
    delay: (i % 7) * 25,
    color: ["var(--primary)", "#22c55e", "#f59e0b", "#38bdf8", "#f43f5e", "#a78bfa"][i % 6],
    round: i % 3 === 0,
  };
});

/* ---------- Formateadores ---------- */

export const formatPhone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
};
export const formatCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
export const formatExpiry = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
};

/* ---------- Componente ---------- */

export function CheckoutDialog({ open, onOpenChange, cart, onPaid }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cart: PhoneCartItem[];
  onPaid: () => void;
}) {
  const PICKUP_ADDRESS = useStoreInfo().address; // se edita en /admin → Mi negocio
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [provincia, setProvincia] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [delivery, setDelivery] = useState<Delivery>("domicilio");
  const [payment, setPayment] = useState<Payment>("tarjeta");
  const [tarjeta, setTarjeta] = useState("");
  const [titular, setTitular] = useState("");
  const [vence, setVence] = useState("");
  const [cvv, setCvv] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [processing, setProcessing] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [phase, setPhase] = useState<"form" | "verifying" | "verified" | "done">("form");

  const { user } = useAccount();
  const [saveData, setSaveData] = useState(true);
  // true = usa la tarjeta guardada en la cuenta (se muestra enmascarada); solo falta el CVV.
  const [useSaved, setUseSaved] = useState(false);

  // Con sesión iniciada: autocompleta los campos vacíos con los datos guardados de la cuenta.
  useEffect(() => {
    if (!open || !user) return;
    const p = user.profile;
    setNombre(v => v || p.nombre);
    setCorreo(v => v || user.correo);
    setTelefono(v => v || p.telefono);
    setDireccion(v => v || p.direccion);
    if (p.provincia) { setProvincia(v => { if (v) return v; setMunicipio(m => m || p.municipio); return p.provincia; }); }
    if (p.card) {
      // Nombre en la tarjeta: el que tiene guardada (si no hubiera, el nombre del perfil en mayúsculas).
      setTitular(v => v || p.card!.holder || p.nombre.toUpperCase());
      setVence(v => v || p.card!.expiry);
    }
  }, [open, user]);

  // Al abrir el pago, si hay tarjeta guardada se usa por defecto.
  const savedCard = user?.profile.card ?? null;
  useEffect(() => { if (open) setUseSaved(!!savedCard); }, [open, savedCard?.last4]); // eslint-disable-line react-hooks/exhaustive-deps

  const dropErrors = (...keys: (keyof Errors)[]) => setErrors(e => { const n = { ...e }; keys.forEach(k => delete n[k]); return n; });

  function useOtherCard() {
    setUseSaved(false);
    setTarjeta(""); setTitular(""); setVence(""); setCvv("");
    dropErrors("tarjeta", "titular", "vence", "cvv");
  }
  function chooseDelivery(v: Delivery) {
    setDelivery(v);
    // Al recoger en tienda no se pide dirección: se limpian sus errores.
    if (v === "tienda") dropErrors("direccion", "provincia", "municipio");
  }

  const subtotal = useMemo(() => cart.reduce((n, i) => n + i.qty * toDop(i.price), 0), [cart]);
  const units = useMemo(() => cart.reduce((n, i) => n + i.qty, 0), [cart]);
  const baseShipping = delivery === "tienda" ? 0 : shippingCost(provincia);
  const shipping = FREE_SHIPPING_FROM > 0 && subtotal >= FREE_SHIPPING_FROM ? 0 : baseShipping;
  const total = subtotal + shipping;

  const clearError = (k: keyof Errors) => setErrors(e => (e[k] ? { ...e, [k]: undefined } : e));

  function validate(): Errors {
    const e: Errors = {};
    if (nombre.trim().split(/\s+/).filter(Boolean).length < 2) e.nombre = "Escribe tu nombre y apellido";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo.trim())) e.correo = "Correo electrónico no válido";
    if (telefono.replace(/\D/g, "").length !== 10) e.telefono = "Debe tener 10 dígitos (ej. 809-555-1234)";
    if (delivery === "domicilio") {
      if (direccion.trim().length < 6) e.direccion = "Escribe la dirección completa de entrega";
      if (!provincia) e.provincia = "Selecciona una provincia";
      else if (!municipio) e.municipio = "Selecciona un municipio";
    }
    if (payment === "tarjeta") {
      if (!(useSaved && savedCard) && tarjeta.replace(/\D/g, "").length < 15) e.tarjeta = "Número de tarjeta incompleto";
      if (titular.trim().length < 3) e.titular = "Nombre como aparece en la tarjeta";
      const m = /^(\d{2})\/(\d{2})$/.exec(vence);
      if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) e.vence = "Usa el formato MM/AA";
      else {
        const now = new Date();
        const exp = new Date(2000 + Number(m[2]), Number(m[1]), 0, 23, 59);
        if (exp < now) e.vence = "La tarjeta está vencida";
      }
      if (!/^\d{3,4}$/.test(cvv)) e.cvv = "CVV no válido";
    }
    return e;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (cart.length === 0) return;
    // Para comprar hay que haber iniciado sesión.
    if (!user) { toast.error("Inicia sesión para finalizar tu compra"); return; }
    // El stock se vuelve a comprobar al pagar por si cambió mientras el cliente llenaba el formulario.
    const lacking = findStockProblems(cart);
    if (lacking.length > 0) {
      toast.error(lacking.map(p => (p.available === 0 ? `${p.name} se agotó` : `De ${p.name} solo quedan ${p.available}`)).join(" · "));
      return;
    }
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Revisa los campos marcados en rojo");
      return;
    }
    setProcessing(true);
    setPhase("verifying");
    // Aquí iría la llamada real a tu pasarela de pago / backend (CardNET, Azul, PayPal, etc.).
    await new Promise(r => setTimeout(r, 1600));
    setPhase("verified");
    await new Promise(r => setTimeout(r, 2600));
    // La base de datos comprueba el stock, lo descuenta y guarda el pedido en un solo paso; devuelve el código de compra (AX-########).
    const placed = await placeOrder({
      items: cart.map(i => ({ id: i.id, name: i.name, qty: i.qty, unitDop: toDop(i.price), color: i.color, storage: i.storage })),
      customer: nombre.trim(), telefono, direccion: delivery === "domicilio" ? direccion.trim() : "", provincia: delivery === "domicilio" ? provincia : "", municipio: delivery === "domicilio" ? municipio : "",
      delivery, payment, totalDop: total,
    });
    if (!placed.ok) {
      setProcessing(false);
      setPhase("form");
      toast.error(placed.error);
      return;
    }
    const code = placed.code;
    setOrderId(code);
    setPhase("done");
    setProcessing(false);
    // Guarda los datos en la cuenta (nunca el número completo de la tarjeta ni el CVV).
    if (user && saveData) {
      updateProfile({
        nombre: nombre.trim(), telefono,
        ...(delivery === "domicilio" ? { direccion: direccion.trim(), provincia, municipio } : {}),
        ...(payment === "tarjeta" ? { card: toSavedCard(tarjeta, titular, vence) ?? user.profile.card } : {}),
      });
    }
    onPaid();
  }

  function close(next: boolean) {
    if (processing) return;
    onOpenChange(next);
    if (!next && orderId) {
      // Reinicia el formulario después de una compra completada.
      setOrderId(null);
      setPhase("form");
      setNombre(""); setCorreo(""); setTelefono(""); setDireccion("");
      setProvincia(""); setMunicipio(""); setTarjeta(""); setTitular(""); setVence(""); setCvv("");
      setDelivery("domicilio"); setPayment("tarjeta"); setErrors({}); setUseSaved(false);
    }
  }

  const err = (k: keyof Errors) => errors[k] && <p className="mt-1 text-xs text-destructive" role="alert">{errors[k]}</p>;
  const invalid = (k: keyof Errors) => (errors[k] ? "border-destructive focus-visible:ring-destructive/30" : "");
  const optionCls = (active: boolean) => `flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${active ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`;

  // Sin sesión iniciada no se puede comprar: se pide iniciar sesión o crear una cuenta.
  if (!user && !orderId) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-md rounded-lg p-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary/10 text-primary"><Lock className="size-6" aria-hidden /></span>
          <DialogTitle className="mt-4 font-display text-xl">Inicia sesión para comprar</DialogTitle>
          <DialogDescription className="mt-2 text-sm leading-6">Para finalizar tu compra necesitas una cuenta. Tu carrito se conserva: inicia sesión o regístrate y vuelve a pulsar «Finalizar compra».</DialogDescription>
          <Button asChild size="lg" className="mt-6 w-full"><Link to="/cuenta" onClick={() => onOpenChange(false)}>Iniciar sesión o crear cuenta</Link></Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[92svh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto rounded-lg p-0 sm:max-w-5xl">
        {phase === "verifying" || phase === "verified" ? (
          <div className="flex min-h-[26rem] flex-col items-center justify-center px-6 py-16 text-center">
            <DialogTitle className="sr-only">Verificando pago</DialogTitle>
            <DialogDescription className="sr-only">Estamos verificando tu pago</DialogDescription>
            <div className="relative grid size-40 place-items-center">
              {phase === "verifying" ? (
                <div className="pay-spinner size-24 rounded-full border-4 border-muted border-t-primary" />
              ) : (
                <>
                  <span className="pay-ring absolute size-24 rounded-full border-2 border-primary" />
                  <span className="pay-ring absolute size-24 rounded-full border-2 border-primary" style={{ animationDelay: "250ms" }} />
                  {CONFETTI.map((c, i) => (
                    <span key={i} className="pay-confetti absolute left-1/2 top-1/2" style={{ "--x": `${c.x}px`, "--y": `${c.y}px`, "--r": `${c.r}deg`, animationDelay: `${300 + c.delay}ms`, background: c.color, borderRadius: c.round ? "9999px" : "2px" } as React.CSSProperties} />
                  ))}
                  <svg viewBox="0 0 100 100" className="pay-pop relative size-28" aria-hidden="true">
                    <circle cx="50" cy="50" r="44" fill="var(--primary)" fillOpacity="0.12" />
                    <circle className="pay-circle" cx="50" cy="50" r="44" fill="none" stroke="var(--primary)" strokeWidth="6" strokeLinecap="round" pathLength="1" />
                    <path className="pay-check" d="M30 52 L45 67 L72 36" fill="none" stroke="var(--primary)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
                  </svg>
                </>
              )}
            </div>
            {phase === "verifying" ? (
              <>
                <p className="mt-6 font-display text-xl">Verificando pago…</p>
                <p className="mt-2 text-sm text-muted-foreground">No cierres esta ventana</p>
              </>
            ) : (
              <>
                <p className="pay-text mt-6 font-display text-2xl">¡Pago verificado!</p>
                <p className="pay-text mt-2 text-sm text-muted-foreground" style={{ animationDelay: "120ms" }}>{money(total)}</p>
              </>
            )}
          </div>
        ) : phase === "done" ? (
          <div className="mx-auto flex max-w-md flex-col items-center px-6 py-14 text-center">
            <CheckCircle2 className="size-16 text-primary" />
            <DialogTitle className="mt-5 font-display text-2xl leading-normal">¡Compra confirmada!</DialogTitle>
            <DialogDescription className="mt-3 leading-6">
              Gracias, {nombre.split(" ")[0]}. Enviamos el detalle de tu pedido a <strong>{correo}</strong>.
            </DialogDescription>
            <p className="mt-5 rounded-md bg-muted px-4 py-2 text-sm">Número de pedido: <strong>{orderId}</strong></p>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">Guárdalo: es tu <strong className="text-foreground">código de compra</strong> para dejar tu reseña.</p>
            <p className="mt-3 text-sm text-muted-foreground">
              {payment === "contra-entrega" && (delivery === "tienda" ? "Pagarás en efectivo cuando retires tu pedido en la tienda." : "Pagarás en efectivo cuando recibas tu pedido.")}
              {payment === "tarjeta" && "El pago con tarjeta fue procesado."}
              {delivery === "tienda" && <span className="mt-1 block">Te avisaremos cuando esté listo para recoger en {PICKUP_ADDRESS}.</span>}
            </p>
            <Button asChild variant="outline" className="mt-8 w-full" size="lg"><Link to="/resenas" onClick={() => close(false)}>Dejar una reseña</Link></Button>
            <Button className="mt-3 w-full" size="lg" onClick={() => close(false)}>Seguir comprando</Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid lg:grid-cols-[1fr_380px]">
            {/* ---- Columna izquierda: datos ---- */}
            <div className="space-y-8 p-5 md:p-8">
              <div>
                <DialogTitle className="font-display text-xl leading-normal md:text-2xl">Finalizar compra</DialogTitle>
                <DialogDescription className="mt-1">Completa tus datos para confirmar el pedido.</DialogDescription>
              </div>

              {user ? (
                <p className="flex items-start gap-2 rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" /> Sesión iniciada como <strong className="text-foreground">{user.correo}</strong>. Autocompletamos tus datos guardados; puedes cambiarlos.</p>
              ) : (
                <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground"><Link to="/cuenta" className="font-semibold text-primary underline-offset-4 hover:underline" onClick={() => onOpenChange(false)}>Inicia sesión o regístrate</Link> y tus datos se autocompletan al pagar.</p>
              )}

              {/* Datos personales */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wide text-primary">1. DATOS DE CONTACTO</h3>
                <div>
                  <Label htmlFor="co-nombre">Nombre completo</Label>
                  <Input id="co-nombre" autoComplete="name" className={`mt-2 ${invalid("nombre")}`} value={nombre} onChange={e => { setNombre(e.target.value); clearError("nombre"); }} placeholder="Juan Pérez" />
                  {err("nombre")}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="co-correo">Correo electrónico</Label>
                    <Input id="co-correo" type="email" autoComplete="email" className={`mt-2 ${invalid("correo")}`} value={correo} onChange={e => { setCorreo(e.target.value); clearError("correo"); }} placeholder="correo@ejemplo.com" />
                    {err("correo")}
                  </div>
                  <div>
                    <Label htmlFor="co-telefono">Número de teléfono</Label>
                    <Input id="co-telefono" type="tel" inputMode="tel" autoComplete="tel" className={`mt-2 ${invalid("telefono")}`} value={telefono} onChange={e => { setTelefono(formatPhone(e.target.value)); clearError("telefono"); }} placeholder="(809) 555-1234" />
                    {err("telefono")}
                  </div>
                </div>
              </section>

              {/* Entrega */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wide text-primary">2. MÉTODO DE ENTREGA</h3>
                <RadioGroup value={delivery} onValueChange={v => chooseDelivery(v as Delivery)} className="grid gap-3 sm:grid-cols-2">
                  <Label htmlFor="d-domicilio" className={optionCls(delivery === "domicilio")}>
                    <RadioGroupItem id="d-domicilio" value="domicilio" className="mt-1" />
                    <span className="flex-1"><span className="flex items-center gap-2 font-semibold"><Truck className="size-4" /> Envío a domicilio</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Lo llevamos a tu dirección</span></span>
                  </Label>
                  <Label htmlFor="d-tienda" className={optionCls(delivery === "tienda")}>
                    <RadioGroupItem id="d-tienda" value="tienda" className="mt-1" />
                    <span className="flex-1"><span className="flex items-center gap-2 font-semibold"><Store className="size-4" /> Recogida en tienda</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Gratis · {PICKUP_ADDRESS}</span></span>
                  </Label>
                </RadioGroup>

                {delivery === "domicilio" ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="co-direccion">Dirección de entrega</Label>
                      <Input id="co-direccion" autoComplete="street-address" className={`mt-2 ${invalid("direccion")}`} value={direccion} onChange={e => { setDireccion(e.target.value); clearError("direccion"); }} placeholder="Calle, número, sector, referencia" />
                      {err("direccion")}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="co-provincia">Provincia</Label>
                        <Select value={provincia} onValueChange={v => { setProvincia(v); setMunicipio(""); clearError("provincia"); }}>
                          <SelectTrigger id="co-provincia" className={`mt-2 w-full ${invalid("provincia")}`}><SelectValue placeholder="Selecciona provincia" /></SelectTrigger>
                          <SelectContent className="max-h-64">{PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                        </Select>
                        {err("provincia")}
                      </div>
                      <div>
                        <Label htmlFor="co-municipio">Municipio</Label>
                        <Select value={municipio} onValueChange={v => { setMunicipio(v); clearError("municipio"); }} disabled={!provincia}>
                          <SelectTrigger id="co-municipio" className={`mt-2 w-full ${invalid("municipio")}`}><SelectValue placeholder={provincia ? "Selecciona municipio" : "Elige primero la provincia"} /></SelectTrigger>
                          <SelectContent className="max-h-64">{(LOCATIONS[provincia] ?? []).map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                        </Select>
                        {err("municipio")}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">Sin costo de envío. Te avisaremos por correo y teléfono cuando tu pedido esté listo para recoger en <strong className="text-foreground">{PICKUP_ADDRESS}</strong>. Lleva tu cédula.</p>
                )}
              </section>

              {/* Pago */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wide text-primary">3. MÉTODO DE PAGO</h3>
                <RadioGroup value={payment} onValueChange={v => setPayment(v as Payment)} className="grid gap-3 sm:grid-cols-2">
                  <Label htmlFor="p-tarjeta" className={optionCls(payment === "tarjeta")}>
                    <RadioGroupItem id="p-tarjeta" value="tarjeta" className="mt-1" />
                    <span className="flex items-center gap-2 font-semibold"><CreditCard className="size-4" /> Tarjeta</span>
                  </Label>
                  <Label htmlFor="p-contra" className={optionCls(payment === "contra-entrega")}>
                    <RadioGroupItem id="p-contra" value="contra-entrega" className="mt-1" />
                    <span className="flex items-center gap-2 font-semibold"><Banknote className="size-4" /> {delivery === "tienda" ? "Pagar en tienda" : "Contra entrega"}</span>
                  </Label>
                </RadioGroup>

                {payment === "tarjeta" && (
                  <div className="space-y-4 rounded-lg border border-border p-4">
                    {savedCard && useSaved && <p className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground"><CreditCard className="size-4 shrink-0" /> Usando tu tarjeta guardada: <strong className="text-foreground">{savedCard.brand} •••• {savedCard.last4}</strong>. Solo escribe el CVV para confirmar.</p>}
                    <div>
                      <Label htmlFor="co-tarjeta">Número de tarjeta</Label>
                      {savedCard && useSaved ? (
                        <div className="mt-2 flex items-center gap-2">
                          <Input id="co-tarjeta" readOnly autoComplete="off" className="font-mono tracking-widest" value={`•••• •••• •••• ${savedCard.last4}`} />
                          <Button type="button" variant="outline" className="shrink-0" onClick={useOtherCard}>Usar otra</Button>
                        </div>
                      ) : (
                        <Input id="co-tarjeta" inputMode="numeric" autoComplete="cc-number" className={`mt-2 ${invalid("tarjeta")}`} value={tarjeta} onChange={e => { setTarjeta(formatCard(e.target.value)); clearError("tarjeta"); }} placeholder="1234 5678 9012 3456" />
                      )}
                      {err("tarjeta")}
                    </div>
                    <div>
                      <Label htmlFor="co-titular">Nombre en la tarjeta</Label>
                      <Input id="co-titular" autoComplete="cc-name" className={`mt-2 ${invalid("titular")}`} value={titular} onChange={e => { setTitular(e.target.value); clearError("titular"); }} placeholder="JUAN PEREZ" />
                      {err("titular")}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="co-vence">Vencimiento</Label>
                        <Input id="co-vence" inputMode="numeric" autoComplete="cc-exp" className={`mt-2 ${invalid("vence")}`} value={vence} onChange={e => { setVence(formatExpiry(e.target.value)); clearError("vence"); }} placeholder="MM/AA" />
                        {err("vence")}
                      </div>
                      <div>
                        <Label htmlFor="co-cvv">CVV</Label>
                        <Input id="co-cvv" inputMode="numeric" autoComplete="cc-csc" type="password" className={`mt-2 ${invalid("cvv")}`} value={cvv} onChange={e => { setCvv(e.target.value.replace(/\D/g, "").slice(0, 4)); clearError("cvv"); }} placeholder="•••" />
                        {err("cvv")}
                      </div>
                    </div>
                  </div>
                )}

                {payment === "contra-entrega" && (
                  <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
                    {delivery === "tienda" ? "Pagas en efectivo cuando retires tu pedido en la tienda." : "Pagas en efectivo al recibir tu pedido."} Ten el monto exacto de <strong className="text-foreground">{money(total)}</strong> listo.
                  </p>
                )}
              </section>
            </div>

            {/* ---- Columna derecha: resumen ---- */}
            <aside className="flex flex-col border-t border-border bg-card p-5 md:p-8 lg:border-l lg:border-t-0">
              <h3 className="font-display text-base">Resumen de compra</h3>
              <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1">
                {cart.map(i => (
                  <li key={i.key} className="flex gap-3">
                    {i.image && <img src={i.image} alt={i.name} className="h-16 w-14 shrink-0 object-contain" />}
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-semibold">{i.name}</p>
                      <p className="text-xs text-muted-foreground">{i.color}{i.storage ? ` · ${storageLabel(i.storage)}` : ""}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Cantidad: {i.qty} × {money(toDop(i.price))}</p>
                    </div>
                    <p className="text-sm font-semibold">{money(toDop(i.price) * i.qty)}</p>
                  </li>
                ))}
              </ul>

              <dl className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal ({units} {units === 1 ? "producto" : "productos"})</dt><dd>{money(subtotal)}</dd></div>
                {delivery === "domicilio" && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Costo de envío</dt>
                    <dd>{!provincia ? "Elige provincia" : shipping === 0 ? "Gratis" : money(shipping)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 text-lg font-semibold"><dt>Total a pagar</dt><dd className="text-primary">{money(total)}</dd></div>
              </dl>

              {user && <Label htmlFor="co-save" className="mt-5 flex cursor-pointer items-start gap-3 text-xs font-normal leading-5 text-muted-foreground"><Checkbox id="co-save" className="mt-0.5" checked={saveData} onCheckedChange={v => setSaveData(v === true)} /><span>Guardar estos datos en mi cuenta (de la tarjeta solo titular, vencimiento y últimos 4 dígitos).</span></Label>}
              <Button type="submit" size="lg" className="mt-6 w-full" disabled={processing || cart.length === 0}>
                {processing ? "Procesando…" : payment === "tarjeta" ? <><Lock /> Pagar ahora</> : "Confirmar compra"}
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1 text-center text-xs text-muted-foreground"><Lock className="size-3" /> Tus datos se envían de forma segura</p>
            </aside>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
