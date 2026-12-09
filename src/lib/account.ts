import { useSyncExternalStore } from "react";
import { friendlyError, reportDbError, supabase } from "@/lib/supabase";

/*
 * CUENTAS DE USUARIO (Supabase Auth)
 * ----------------------------------
 * El registro, el inicio de sesión y las contraseñas los maneja Supabase Auth (la contraseña nunca se guarda en la tienda).
 * Los datos del cliente viven en la tabla `profiles` y el rol de administrador en la tabla `admins` (ver supabase_schema.sql).
 *
 * SEGURIDAD DE LA TARJETA: NUNCA se guarda el número completo ni el CVV.
 * Solo se guarda lo que es seguro mostrar: titular, vencimiento, marca y últimos 4 dígitos.
 * Para guardar tarjetas de verdad hay que usar la pasarela de pago (CardNET, Azul, Stripe...) que las tokeniza.
 */

export const CONSENT_VERSION = "2026-11";

/*
 * AVISO DE RESPONSABILIDAD Y CONSENTIMIENTO — borrador.
 * Pide a un abogado que lo revise y lo adapte a tu negocio y a la Ley núm. 172-13 de protección de datos personales de RD antes de publicar.
 */
export const CONSENT_SECTIONS: { title: string; paragraphs: string[] }[] = [
  { title: "Objeto y aceptación", paragraphs: [
    "El presente aviso regula la creación y el uso de la cuenta de usuario de AnalogixTech (en lo adelante, «la Tienda»).",
    "Al crear una cuenta o iniciar sesión, el usuario declara que ha leído, comprendido y aceptado íntegramente este aviso de responsabilidad y consentimiento.",
  ] },
  { title: "Datos que se recopilan", paragraphs: [
    "La Tienda recopila los datos que el usuario introduce de forma voluntaria: nombre y apellido, correo electrónico, número de teléfono, dirección de entrega, provincia y municipio.",
    "En cuanto a las tarjetas de pago, únicamente se conservan el nombre del titular, la fecha de vencimiento, la marca y los últimos cuatro dígitos del número, con el fin exclusivo de identificar la tarjeta y facilitar el pago.",
  ] },
  { title: "Finalidad del tratamiento", paragraphs: [
    "Los datos se utilizan para autocompletar los formularios de compra y entrega cuando el usuario inicia sesión, para gestionar y entregar sus pedidos y para comunicarse con él sobre el estado de los mismos.",
    "Los datos no serán vendidos ni cedidos a terceros con fines comerciales, salvo los proveedores estrictamente necesarios para procesar el pago o entregar el pedido, o cuando una autoridad competente lo exija conforme a la ley.",
  ] },
  { title: "Datos de tarjeta y seguridad del pago", paragraphs: [
    "El número completo de la tarjeta y el código de seguridad (CVV) nunca se almacenan. El usuario deberá ingresarlos cada vez que desee pagar con tarjeta.",
    "Los pagos se procesan a través de medios de pago autorizados, sujetos a sus propias condiciones de seguridad y a las de la entidad emisora de la tarjeta.",
  ] },
  { title: "Veracidad de la información y responsabilidad del usuario", paragraphs: [
    "El usuario se compromete a proporcionar información verdadera, completa y actualizada, y es el único responsable de los perjuicios que puedan derivarse de datos erróneos o desactualizados, incluidos retrasos o fallos en la entrega.",
    "El usuario debe mantener su contraseña en estricta confidencialidad, utilizar una contraseña segura y cerrar sesión al terminar cuando use equipos compartidos o públicos. Toda actividad realizada con su sesión iniciada se presumirá realizada por él.",
  ] },
  { title: "Limitación de responsabilidad de la Tienda", paragraphs: [
    "La Tienda adopta medidas razonables para proteger la información de sus usuarios; sin embargo, no será responsable por accesos no autorizados a la cuenta que sean consecuencia de la negligencia del usuario, tales como compartir su contraseña, dejar la sesión abierta en un equipo ajeno o utilizar dispositivos sin protección.",
    "Tampoco responderá por interrupciones del servicio o pérdidas de información originadas por causas ajenas a su control. Lo anterior se entiende sin perjuicio de los derechos irrenunciables que la ley reconoce a los consumidores.",
  ] },
  { title: "Derechos del titular de los datos", paragraphs: [
    "De conformidad con la Ley núm. 172-13 sobre Protección Integral de los Datos Personales de la República Dominicana, el usuario puede acceder a sus datos, rectificarlos, actualizarlos y solicitar su eliminación en cualquier momento.",
    "Estos derechos pueden ejercerse directamente desde la sección «Mi cuenta» o contactando a la Tienda por sus canales de atención.",
  ] },
  { title: "Conservación y eliminación", paragraphs: [
    "Los datos se conservarán mientras la cuenta permanezca activa. Cuando el usuario elimine su cuenta, se borrarán los datos personales y de pago asociados a ella, salvo aquellos que la Tienda deba conservar por obligación legal.",
  ] },
  { title: "Modificaciones", paragraphs: [
    "La Tienda podrá actualizar este aviso cuando sea necesario. Los cambios sustanciales se comunicarán al usuario y podrán requerir una nueva aceptación para continuar utilizando la cuenta.",
  ] },
  { title: "Consentimiento", paragraphs: [
    "Al marcar la casilla de aceptación y crear su cuenta, el usuario otorga su consentimiento libre, expreso e informado para el tratamiento de sus datos en los términos aquí descritos.",
  ] },
];

export type SavedCard = { holder: string; last4: string; expiry: string; brand: string };
export type Profile = { nombre: string; telefono: string; direccion: string; provincia: string; municipio: string; card: SavedCard | null };
export type Role = "user" | "admin";
export type AccountUser = { id: string; correo: string; profile: Profile; consentAt: string; role: Role };

/** Correo del dueño de la tienda: se vuelve administrador al confirmar su correo (lo decide la base de datos, ver supabase_schema.sql). */
export const ADMIN_EMAIL = "rogersavinon@gmail.com";
export const isAdmin = (user: AccountUser | null | undefined) => user?.role === "admin";

type Result = { ok: true; confirm?: boolean } | { ok: false; error: string };
type ProfileRow = {
  id: string; correo: string; nombre: string; telefono: string; direccion: string; provincia: string; municipio: string;
  card_holder: string | null; card_last4: string | null; card_expiry: string | null; card_brand: string | null; consent_at: string;
};
type AccountState = { user: AccountUser | null; ready: boolean };

export const emptyProfile: Profile = { nombre: "", telefono: "", direccion: "", provincia: "", municipio: "", card: null };

const SERVER_STATE: AccountState = { user: null, ready: false };
let state: AccountState = SERVER_STATE;
let authUser: { id: string; email: string } | null = null;
let profileRow: ProfileRow | null = null;
let admin = false;
let ready = false;
let started = false;
let syncToken = 0;
const listeners = new Set<() => void>();

const normEmail = (v: string) => v.trim().toLowerCase();

function rowToProfile(r: ProfileRow): Profile {
  return {
    nombre: r.nombre ?? "", telefono: r.telefono ?? "", direccion: r.direccion ?? "", provincia: r.provincia ?? "", municipio: r.municipio ?? "",
    card: r.card_last4 ? { holder: r.card_holder ?? "", last4: r.card_last4, expiry: r.card_expiry ?? "", brand: r.card_brand ?? "Tarjeta" } : null,
  };
}
function patchToRow(patch: Partial<Profile>) {
  const row: Record<string, string | null> = {};
  for (const k of ["nombre", "telefono", "direccion", "provincia", "municipio"] as const) if (patch[k] !== undefined) row[k] = patch[k]!;
  if (patch.card !== undefined) {
    row["card_holder"] = patch.card?.holder ?? null; row["card_last4"] = patch.card?.last4 ?? null;
    row["card_expiry"] = patch.card?.expiry ?? null; row["card_brand"] = patch.card?.brand ?? null;
  }
  return row;
}

function publish() {
  const user: AccountUser | null = authUser
    ? {
        id: authUser.id, correo: authUser.email,
        profile: profileRow ? rowToProfile(profileRow) : { ...emptyProfile },
        consentAt: profileRow?.consent_at ?? "", role: admin ? "admin" : "user",
      }
    : null;
  state = { user, ready };
  listeners.forEach(l => l());
}

/** Lee el perfil y el rol del usuario con sesión (o limpia todo si no hay sesión). */
async function syncSession(u: { id: string; email?: string | null } | null) {
  const token = ++syncToken;
  if (!u) { authUser = null; profileRow = null; admin = false; ready = true; publish(); notify(); return; }
  try {
    const [p, a] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", u.id).maybeSingle(),
      supabase.from("admins").select("user_id").eq("user_id", u.id).maybeSingle(),
    ]);
    if (token !== syncToken) return;
    let row = (p.data as ProfileRow | null) ?? null;
    if (!row && !p.error) {
      // Respaldo: si por alguna razón el perfil no se creó solo, se crea ahora.
      const ins = await supabase.from("profiles").insert({ id: u.id, correo: normEmail(u.email ?? "") }).select("*").maybeSingle();
      if (token !== syncToken) return;
      row = (ins.data as ProfileRow | null) ?? null;
    }
    authUser = { id: u.id, email: normEmail(u.email ?? "") };
    profileRow = row;
    admin = !!a.data;
  } catch (e) {
    if (token !== syncToken) return;
    console.error("[Supabase] No se pudo leer la cuenta", e);
    authUser = { id: u.id, email: normEmail(u.email ?? "") };
  }
  ready = true;
  publish();
  notify();
}

const accountListeners = new Set<(user: AccountUser | null) => void>();
const notify = () => accountListeners.forEach(l => l(state.user));
/** Para otros módulos (ventas…) que deben limpiar datos privados al cerrar sesión o cambiar de usuario. */
export function onAccountChange(l: (user: AccountUser | null) => void) { accountListeners.add(l); return () => { accountListeners.delete(l); }; }

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
    // No se llama a Supabase dentro del propio callback (puede bloquearse): se hace en el siguiente ciclo.
    setTimeout(() => { void syncSession(session?.user ?? null); }, 0);
  });
  supabase.auth.getSession().then(
    ({ data }) => { void syncSession(data.session?.user ?? null); },
    () => { void syncSession(null); },
  );
}
function subscribe(l: () => void) { start(); listeners.add(l); return () => { listeners.delete(l); }; }

/* ---------- Utilidades de tarjeta (solo datos seguros) ---------- */

export function cardBrand(number: string) {
  const d = number.replace(/\D/g, "");
  if (/^4/.test(d)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
  if (/^3[47]/.test(d)) return "American Express";
  if (/^6/.test(d)) return "Discover";
  return "Tarjeta";
}
/** Convierte el número completo en la versión segura. El número completo NO se conserva. */
export function toSavedCard(number: string, holder: string, expiry: string): SavedCard | null {
  const d = number.replace(/\D/g, "");
  if (d.length < 15) return null;
  return { holder: holder.trim(), last4: d.slice(-4), expiry, brand: cardBrand(d) };
}

/* ---------- Acciones ---------- */

export async function registerUser(input: { nombre: string; correo: string; telefono: string; password: string; consent: boolean }): Promise<Result> {
  start();
  const correo = normEmail(input.correo);
  if (!input.consent) return { ok: false, error: "Debes aceptar el aviso de responsabilidad para crear tu cuenta" };
  if (input.nombre.trim().split(/\s+/).filter(Boolean).length < 2) return { ok: false, error: "Escribe tu nombre y apellido" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return { ok: false, error: "Correo electrónico no válido" };
  if (input.password.length < 8) return { ok: false, error: "La contraseña debe tener al menos 8 caracteres" };
  const exists = { ok: false as const, error: "Ya existe una cuenta con ese correo. Inicia sesión." };
  try {
    const { data, error } = await supabase.auth.signUp({
      email: correo, password: input.password,
      options: {
        data: { nombre: input.nombre.trim(), telefono: input.telefono, consent_version: CONSENT_VERSION },
        ...(typeof window !== "undefined" ? { emailRedirectTo: `${window.location.origin}/cuenta` } : {}),
      },
    });
    if (error) {
      if (/already registered|already been registered|user_already_exists/i.test(error.message)) return exists;
      if (/rate limit|too many/i.test(error.message)) return { ok: false, error: "Demasiados intentos. Espera unos minutos e intenta de nuevo." };
      if (/password/i.test(error.message)) return { ok: false, error: "La contraseña es demasiado débil. Usa al menos 8 caracteres combinando letras y números." };
      return { ok: false, error: friendlyError(error, "No se pudo crear la cuenta") };
    }
    // Con la confirmación de correo activada, un correo ya registrado vuelve sin error y sin identidades.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return exists;
    if (!data.session) return { ok: true, confirm: true };
    await syncSession(data.user);
    return { ok: true };
  } catch (e) { return { ok: false, error: friendlyError(e, "No se pudo crear la cuenta") }; }
}

export async function loginUser(correoRaw: string, password: string): Promise<Result> {
  start();
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email: normEmail(correoRaw), password });
    if (error) {
      if (/not confirmed/i.test(error.message)) return { ok: false, error: "Confirma tu correo: te enviamos un enlace al registrarte." };
      if (/rate limit|too many/i.test(error.message)) return { ok: false, error: "Demasiados intentos. Espera unos minutos e intenta de nuevo." };
      if (/invalid login|invalid_credentials/i.test(error.message)) return { ok: false, error: "Correo o contraseña incorrectos" };
      return { ok: false, error: friendlyError(error, "No se pudo iniciar sesión") };
    }
    await syncSession(data.user);
    return { ok: true };
  } catch (e) { return { ok: false, error: friendlyError(e, "No se pudo iniciar sesión") }; }
}

export function logoutUser() {
  void syncSession(null);
  supabase.auth.signOut().catch(e => console.error("[Supabase] signOut", e));
}

export function updateProfile(patch: Partial<Profile>) {
  if (!authUser || !profileRow) return;
  const row = patchToRow(patch);
  if (Object.keys(row).length === 0) return;
  const id = authUser.id;
  profileRow = { ...profileRow, ...row } as ProfileRow;
  publish();
  Promise.resolve(supabase.from("profiles").update(row).eq("id", id)).then(
    ({ error }) => { if (error) { reportDbError("No se pudieron guardar tus datos", error); void syncSession({ id, email: authUser?.email ?? "" }); } },
    (e: unknown) => reportDbError("No se pudieron guardar tus datos", e),
  );
}

export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc("delete_my_account");
  if (error) { reportDbError("No se pudo eliminar la cuenta", error); return; }
  logoutUser();
}

/** Usuario con sesión iniciada (fuera de React). */
export function getAccountUser() { start(); return state.user; }

export function useAccount() {
  return useSyncExternalStore(subscribe, () => { start(); return state; }, () => SERVER_STATE);
}
