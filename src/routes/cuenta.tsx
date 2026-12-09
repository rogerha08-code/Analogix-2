import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowLeft, BadgeCheck, CreditCard, Eye, EyeOff, Home, LoaderCircle, Lock, LogOut, Mail, MapPin, Phone, ScrollText, ShieldCheck, ShoppingBag, Star, Trash2, Truck, UserRound, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { BrandLogo } from "@/components/brand-logo";
import { ConsentDialog } from "@/components/consent-dialog";
import { PhoneCartButton } from "@/components/phone-cart";
import { LOCATIONS, PROVINCES, formatCard, formatExpiry, formatPhone } from "@/components/checkout-dialog";
import { deleteAccount, isAdmin, loginUser, logoutUser, registerUser, toSavedCard, updateProfile, useAccount } from "@/lib/account";

export const Route = createFileRoute("/cuenta")({
  head: () => ({ meta: [
    { title: "Mi cuenta | AnalogixTech" },
    { name: "description", content: "Crea tu cuenta o inicia sesión en AnalogixTech y compra más rápido con tus datos autocompletados." },
    { name: "robots", content: "noindex" },
  ] }),
  component: CuentaPage,
});

function CuentaPage() {
  const { user } = useAccount();
  return <main className="min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-10">
        <Link to="/" aria-label="AnalogixTech — volver al inicio"><BrandLogo className="h-auto w-44 md:w-60" /></Link>
        <div className="flex items-center gap-2"><Button asChild variant="ghost"><Link to="/"><ArrowLeft className="size-4" /><span className="hidden sm:inline">Inicio</span></Link></Button><PhoneCartButton /></div>
      </div>
    </header>
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80" style={{ background: "radial-gradient(60% 100% at 50% 0%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%)" }} />
      <div className="relative mx-auto max-w-6xl px-5 py-10 md:px-10 md:py-16">
        <p className="mb-5 flex items-center gap-2 text-xs font-semibold text-primary"><span className="h-px w-7 bg-primary" /> ANALOGIXTECH / MI CUENTA</p>
        {user ? (isAdmin(user) ? <AdminAccountView key={user.id} /> : <ProfileView key={user.id} />) : <AuthView />}
      </div>
    </div>
    <footer className="border-t border-border px-5 py-8"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5"><Link to="/" aria-label="AnalogixTech — inicio"><BrandLogo className="w-40" loading="lazy" /></Link><p className="text-xs text-muted-foreground">© 2026 AnalogixTech</p></div></footer>
  </main>;
}

/* ---------------- Piezas reutilizables ---------------- */

function IconField({ id, label, icon: Icon, hint, right, ...props }: { id: string; label: string; icon: typeof Mail; hint?: ReactNode; right?: ReactNode } & React.ComponentProps<"input">) {
  return <div>
    <Label htmlFor={id} className="text-sm">{label}</Label>
    <div className="relative mt-2">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input id={id} {...props} className={`h-12 bg-background pl-10 ${right ? "pr-11" : ""}`} />
      {right && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
    {hint}
  </div>;
}

function PasswordField({ id, label, hint, ...props }: { id: string; label: string; hint?: ReactNode } & Omit<React.ComponentProps<"input">, "type">) {
  const [show, setShow] = useState(false);
  return <IconField id={id} label={label} icon={Lock} hint={hint} type={show ? "text" : "password"} {...props}
    right={<Button type="button" variant="ghost" size="icon" className="size-9" onClick={() => setShow(s => !s)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</Button>} />;
}

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return { score, label: ["Muy débil", "Débil", "Aceptable", "Buena", "Excelente"][score] ?? "" };
}
function StrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const { score, label } = strength(password);
  const color = score <= 1 ? "bg-destructive" : score === 2 ? "bg-amber-500" : "bg-emerald-500";
  return <div className="mt-2" aria-live="polite">
    <div className="flex gap-1.5">{[1, 2, 3, 4].map(n => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= score ? color : "bg-muted"}`} />)}</div>
    <p className="mt-1.5 text-xs text-muted-foreground">Seguridad de la contraseña: <span className="text-foreground">{label}</span></p>
  </div>;
}

function SectionCard({ icon: Icon, title, desc, children }: { icon: typeof Mail; title: string; desc?: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-border bg-card p-5 md:p-7">
    <div className="flex items-start gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary"><Icon className="size-5" /></span>
      <div><h2 className="font-display text-lg leading-normal">{title}</h2>{desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}</div>
    </div>
    <div className="mt-6">{children}</div>
  </section>;
}

/* ---------------- Registro e inicio de sesión ---------------- */

const benefits = [
  { icon: Zap, title: "Compra en segundos", text: "Tus datos de contacto y entrega se completan solos al pagar." },
  { icon: ShieldCheck, title: "Pagos protegidos", text: "Nunca guardamos el número completo de tu tarjeta ni tu CVV." },
  { icon: Truck, title: "Envío o recogida", text: "Recibe en tu dirección o retira en nuestra tienda." },
];

function AuthView() {
  const [tab, setTab] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consentOpen, setConsentOpen] = useState(false);
  const [login, setLogin] = useState({ correo: "", password: "" });
  const [reg, setReg] = useState({ nombre: "", correo: "", telefono: "", password: "", confirm: "", consent: false });
  const mismatch = reg.confirm.length > 0 && reg.password !== reg.confirm;

  async function doLogin(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    const r = await loginUser(login.correo, login.password);
    setBusy(false);
    if (!r.ok) setError(r.error); else toast.success("¡Bienvenido de nuevo!");
  }
  async function doRegister(e: React.FormEvent) {
    e.preventDefault(); setError("");
    if (reg.password !== reg.confirm) { setError("Las contraseñas no coinciden"); return; }
    setBusy(true);
    const r = await registerUser({ nombre: reg.nombre, correo: reg.correo, telefono: reg.telefono, password: reg.password, consent: reg.consent });
    setBusy(false);
    if (!r.ok) setError(r.error);
    else if (r.confirm) { toast.success("¡Cuenta creada! Te enviamos un correo: confírmalo y luego inicia sesión", { duration: 10000 }); setTab("login"); setLogin(l => ({ ...l, correo: reg.correo })); }
    else toast.success("¡Cuenta creada! Completa tus datos para comprar más rápido");
  }
  const errorBox = error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>;
  const spinner = <LoaderCircle className="animate-spin" />;

  return <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-2xl lg:grid-cols-[1fr_1.1fr]">
    {/* Panel de marca */}
    <aside className="relative overflow-hidden p-7 md:p-12" style={{ background: "radial-gradient(120% 90% at 0% 0%, color-mix(in oklab, var(--primary) 30%, transparent), transparent 62%), var(--secondary)" }}>
      <div className="lg:sticky lg:top-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><BadgeCheck className="size-3.5" /> CUENTA ANALOGIXTECH</span>
        <h1 className="mt-6 font-display text-3xl leading-tight md:text-5xl">Compra más rápido con tu cuenta</h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground md:text-base">Guarda tus datos una sola vez y olvídate de llenar formularios en cada pedido.</p>
        <ul className="mt-10 hidden space-y-5 lg:block">{benefits.map(b => <li key={b.title} className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-background/60 text-primary"><b.icon className="size-5" /></span>
          <div><p className="font-semibold">{b.title}</p><p className="mt-0.5 text-sm text-muted-foreground">{b.text}</p></div>
        </li>)}</ul>
      </div>
    </aside>

    {/* Formularios */}
    <div className="p-6 md:p-12">
      <Tabs value={tab} onValueChange={v => { setTab(v); setError(""); }}>
        <TabsList className="grid h-12 w-full grid-cols-2 p-1"><TabsTrigger value="login" className="h-full text-sm">Iniciar sesión</TabsTrigger><TabsTrigger value="registro" className="h-full text-sm">Crear cuenta</TabsTrigger></TabsList>

        <TabsContent value="login" className="mt-8">
          <h2 className="font-display text-2xl leading-normal">Qué bueno verte</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ingresa con tu correo y contraseña.</p>
          <form onSubmit={doLogin} className="mt-7 space-y-5" noValidate>
            <IconField id="l-correo" label="Correo electrónico" icon={Mail} type="email" autoComplete="email" placeholder="correo@ejemplo.com" value={login.correo} onChange={e => setLogin({ ...login, correo: e.target.value })} />
            <PasswordField id="l-pass" label="Contraseña" autoComplete="current-password" placeholder="Tu contraseña" value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} />
            {errorBox}
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy || !login.correo || !login.password}>{busy ? <>{spinner} Iniciando sesión…</> : "Iniciar sesión"}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">¿Aún no tienes cuenta? <button type="button" className="font-semibold text-primary underline-offset-4 hover:underline" onClick={() => { setTab("registro"); setError(""); }}>Regístrate gratis</button></p>
        </TabsContent>

        <TabsContent value="registro" className="mt-8">
          <h2 className="font-display text-2xl leading-normal">Crea tu cuenta</h2>
          <p className="mt-1 text-sm text-muted-foreground">Solo toma un minuto.</p>
          <form onSubmit={doRegister} className="mt-7 space-y-7" noValidate>
            <fieldset className="space-y-5">
              <legend className="mb-4 text-xs font-semibold tracking-wide text-primary">1 · DATOS PERSONALES</legend>
              <IconField id="r-nombre" label="Nombre completo" icon={UserRound} autoComplete="name" placeholder="Juan Pérez" value={reg.nombre} onChange={e => setReg({ ...reg, nombre: e.target.value })} />
              <div className="grid gap-5 sm:grid-cols-2">
                <IconField id="r-correo" label="Correo electrónico" icon={Mail} type="email" autoComplete="email" placeholder="correo@ejemplo.com" value={reg.correo} onChange={e => setReg({ ...reg, correo: e.target.value })} />
                <IconField id="r-tel" label="Teléfono" icon={Phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="(809) 555-1234" value={reg.telefono} onChange={e => setReg({ ...reg, telefono: formatPhone(e.target.value) })} />
              </div>
            </fieldset>
            <fieldset className="space-y-5">
              <legend className="mb-4 text-xs font-semibold tracking-wide text-primary">2 · SEGURIDAD</legend>
              <PasswordField id="r-pass" label="Contraseña" autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={reg.password} onChange={e => setReg({ ...reg, password: e.target.value })} hint={<StrengthMeter password={reg.password} />} />
              <PasswordField id="r-conf" label="Repite la contraseña" autoComplete="new-password" placeholder="Vuelve a escribirla" value={reg.confirm} onChange={e => setReg({ ...reg, confirm: e.target.value })} hint={mismatch ? <p className="mt-1.5 text-xs text-destructive" role="alert">Las contraseñas no coinciden</p> : null} />
            </fieldset>

            <div className={`rounded-xl border p-4 transition-colors ${reg.consent ? "border-primary/60 bg-primary/5" : "border-border bg-background"}`}>
              <div className="flex items-start gap-3">
                <Checkbox id="consent" className="mt-0.5" checked={reg.consent} onCheckedChange={v => { if (v === true) setConsentOpen(true); else setReg(r => ({ ...r, consent: false })); }} />
                <Label htmlFor="consent" className="block text-sm font-normal leading-6">Acepto el <button type="button" className="font-semibold text-primary underline-offset-4 hover:underline" onClick={e => { e.preventDefault(); setConsentOpen(true); }}>aviso de responsabilidad y consentimiento</button> y autorizo el uso de mis datos para autocompletar mis compras.</Label>
              </div>
              <button type="button" className="mt-3 flex items-center gap-1.5 pl-7 text-xs text-muted-foreground hover:text-foreground" onClick={() => setConsentOpen(true)}><ScrollText className="size-3.5" /> Leer el aviso completo</button>
            </div>

            {errorBox}
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy || !reg.consent}>{busy ? <>{spinner} Creando cuenta…</> : "Crear mi cuenta"}</Button>
            {!reg.consent && <p className="-mt-3 text-center text-xs text-muted-foreground">Para continuar debes aceptar el aviso de responsabilidad.</p>}
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">¿Ya tienes cuenta? <button type="button" className="font-semibold text-primary underline-offset-4 hover:underline" onClick={() => { setTab("login"); setError(""); }}>Inicia sesión</button></p>
        </TabsContent>
      </Tabs>
    </div>
    <ConsentDialog open={consentOpen} onOpenChange={setConsentOpen} onAccept={() => setReg(r => ({ ...r, consent: true }))} />
  </div>;
}

/* ---------------- Cuenta del administrador ---------------- */
/* El admin no es un cliente: sin dirección, tarjeta, "perfil completado" ni opción de borrar la cuenta. Solo trabaja. */

function AdminAccountView() {
  const { user } = useAccount();
  const name = user!.profile.nombre || user!.correo;
  return <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 text-center md:p-10">
    <div className="mx-auto grid size-20 place-items-center rounded-full bg-primary text-3xl font-bold text-primary-foreground">{name.charAt(0).toUpperCase()}</div>
    <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><ShieldCheck className="size-3.5" /> ADMINISTRADOR</span>
    <h1 className="mt-4 font-display text-2xl leading-normal">{name}</h1>
    <p className="mt-1 break-all text-sm text-muted-foreground">{user!.correo}</p>
    <div className="mt-8 grid gap-2">
      <Button asChild size="lg"><Link to="/admin"><ShieldCheck /> Ir al panel de administrador</Link></Button>
      <Button asChild variant="outline"><Link to="/"><ShoppingBag /> Ver la tienda</Link></Button>
      <Button variant="outline" onClick={() => { logoutUser(); toast.info("Sesión cerrada"); }}><LogOut /> Cerrar sesión</Button>
    </div>
  </div>;
}

/* ---------------- Perfil con sesión iniciada ---------------- */

function ProfileView() {
  const { user } = useAccount();
  const p = user!.profile;
  const [f, setF] = useState({ nombre: p.nombre, telefono: p.telefono, direccion: p.direccion, provincia: p.provincia, municipio: p.municipio });
  const [card, setCard] = useState({ numero: "", titular: p.card?.holder ?? "", vence: p.card?.expiry ?? "" });
  const [consentOpen, setConsentOpen] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF(s => ({ ...s, [k]: v }));

  const checks = [p.nombre, p.telefono, p.direccion, p.provincia, p.municipio, p.card];
  const done = checks.filter(Boolean).length;
  const percent = Math.round((done / checks.length) * 100);
  const first = (p.nombre || user!.correo).split(" ")[0] ?? "";

  function saveData(e: React.FormEvent) {
    e.preventDefault();
    if (f.nombre.trim().split(/\s+/).filter(Boolean).length < 2) { toast.error("Escribe tu nombre y apellido"); return; }
    updateProfile({ ...f, nombre: f.nombre.trim() });
    toast.success("Datos guardados. Se autocompletarán al pagar");
  }
  function saveCard(e: React.FormEvent) {
    e.preventDefault();
    const m = /^(\d{2})\/(\d{2})$/.exec(card.vence);
    const saved = toSavedCard(card.numero, card.titular, card.vence);
    if (!saved) { toast.error("Número de tarjeta incompleto"); return; }
    if (saved.holder.length < 3) { toast.error("Escribe el nombre como aparece en la tarjeta"); return; }
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) { toast.error("Vencimiento en formato MM/AA"); return; }
    updateProfile({ card: saved });
    setCard(c => ({ ...c, numero: "" }));
    toast.success(`${saved.brand} •••• ${saved.last4} guardada`);
  }

  return <div className="grid gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
    {/* Columna lateral */}
    <aside className="space-y-4 lg:sticky lg:top-28">
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-primary text-3xl font-bold text-primary-foreground">{first.charAt(0).toUpperCase()}</div>
        <h1 className="mt-4 font-display text-xl leading-normal">{p.nombre || first}</h1>
        <p className="mt-1 break-all text-sm text-muted-foreground">{user!.correo}</p>
        <p className="mt-1 text-xs text-muted-foreground">Cliente desde {new Date(user!.consentAt).toLocaleDateString("es-DO", { month: "long", year: "numeric" })}</p>
        {percent < 100 && <div className="mt-6 text-left">
          <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">Perfil completado</span><span className="font-semibold">{percent}%</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} /></div>
          <p className="mt-2 text-xs text-muted-foreground">Complétalo para que tus compras se llenen solas.</p>
        </div>}
        <div className="mt-6 grid gap-2">
          {isAdmin(user) && <Button asChild variant="secondary"><Link to="/admin"><ShieldCheck /> Panel de administrador</Link></Button>}
          <Button asChild><Link to="/"><ShoppingBag /> Seguir comprando</Link></Button>
          <Button asChild variant="outline"><Link to="/resenas"><Star /> Escribir una reseña</Link></Button>
          <Button variant="outline" onClick={() => { logoutUser(); toast.info("Sesión cerrada"); }}><LogOut /> Cerrar sesión</Button>
        </div>
      </div>
    </aside>

    {/* Contenido */}
    <div className="space-y-6">
      <SectionCard icon={Home} title="Datos de contacto y entrega" desc="Se usan para autocompletar tu pedido al pagar.">
        <form onSubmit={saveData} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <IconField id="p-nombre" label="Nombre completo" icon={UserRound} autoComplete="name" value={f.nombre} onChange={e => set("nombre", e.target.value)} />
            <IconField id="p-tel" label="Teléfono" icon={Phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="(809) 555-1234" value={f.telefono} onChange={e => set("telefono", formatPhone(e.target.value))} />
          </div>
          <IconField id="p-dir" label="Dirección de entrega" icon={MapPin} autoComplete="street-address" placeholder="Calle, número, sector, referencia" value={f.direccion} onChange={e => set("direccion", e.target.value)} />
          <div className="grid gap-5 sm:grid-cols-2">
            <div><Label htmlFor="p-prov">Provincia</Label>
              <Select value={f.provincia} onValueChange={v => setF(s => ({ ...s, provincia: v, municipio: "" }))}><SelectTrigger id="p-prov" className="mt-2 h-12 w-full bg-background"><SelectValue placeholder="Selecciona provincia" /></SelectTrigger><SelectContent className="max-h-64">{PROVINCES.map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
            <div><Label htmlFor="p-mun">Municipio</Label>
              <Select value={f.municipio} onValueChange={v => set("municipio", v)} disabled={!f.provincia}><SelectTrigger id="p-mun" className="mt-2 h-12 w-full bg-background"><SelectValue placeholder={f.provincia ? "Selecciona municipio" : "Elige primero la provincia"} /></SelectTrigger><SelectContent className="max-h-64">{(LOCATIONS[f.provincia] ?? []).map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <Button type="submit" size="lg" className="w-full sm:w-auto">Guardar mis datos</Button>
        </form>
      </SectionCard>

      <SectionCard icon={CreditCard} title="Tarjeta de pago" desc="Guarda tu tarjeta para identificarla rápido al pagar.">
        {p.card ? <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border p-5" style={{ background: "linear-gradient(135deg, color-mix(in oklab, var(--primary) 22%, var(--secondary)), var(--secondary))" }}>
          <div><p className="text-xs text-muted-foreground">{p.card.brand}</p><p className="mt-1 font-mono text-xl tracking-widest">•••• •••• •••• {p.card.last4}</p><p className="mt-3 text-xs text-muted-foreground">{p.card.holder} · vence {p.card.expiry}</p></div>
          <Button type="button" variant="outline" size="sm" onClick={() => { updateProfile({ card: null }); setCard({ numero: "", titular: "", vence: "" }); toast.info("Tarjeta eliminada"); }}><Trash2 /> Quitar</Button>
        </div> : <p className="mb-6 rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">Todavía no tienes una tarjeta guardada.</p>}
        <form onSubmit={saveCard} className="space-y-5" noValidate>
          <IconField id="c-num" label="Número de tarjeta" icon={CreditCard} inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012 3456" value={card.numero} onChange={e => setCard(c => ({ ...c, numero: formatCard(e.target.value) }))} />
          <div className="grid gap-5 sm:grid-cols-2">
            <IconField id="c-tit" label="Nombre en la tarjeta" icon={UserRound} autoComplete="off" placeholder="JUAN PEREZ" value={card.titular} onChange={e => setCard(c => ({ ...c, titular: e.target.value }))} />
            <IconField id="c-vence" label="Vencimiento" icon={BadgeCheck} inputMode="numeric" autoComplete="off" placeholder="MM/AA" value={card.vence} onChange={e => setCard(c => ({ ...c, vence: formatExpiry(e.target.value) }))} />
          </div>
          <p className="flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /> Por seguridad, el número completo y el CVV no se almacenan. Solo conservamos el titular, el vencimiento y los últimos 4 dígitos; el resto lo ingresas al momento de pagar.</p>
          <Button type="submit" variant="outline" size="lg" className="w-full sm:w-auto">{p.card ? "Reemplazar tarjeta" : "Guardar tarjeta"}</Button>
        </form>
      </SectionCard>

      <SectionCard icon={ShieldCheck} title="Privacidad y consentimiento">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">Aceptaste el aviso de responsabilidad el {new Date(user!.consentAt).toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" })}.</p>
          <Button variant="outline" onClick={() => setConsentOpen(true)}><ScrollText /> Ver aviso</Button>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
          <div><p className="text-sm font-semibold">Eliminar cuenta</p><p className="text-xs text-muted-foreground">Borra tu cuenta y todos tus datos guardados.</p></div>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="outline" className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"><Trash2 /> Eliminar mi cuenta</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>¿Eliminar tu cuenta?</AlertDialogTitle><AlertDialogDescription>Se borrarán tus datos de contacto, tu dirección y tu tarjeta guardada. Esta acción no se puede deshacer.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { void deleteAccount().then(() => toast.info("Cuenta eliminada")); }}>Sí, eliminar</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SectionCard>
    </div>
    <ConsentDialog open={consentOpen} onOpenChange={setConsentOpen} />
  </div>;
}
