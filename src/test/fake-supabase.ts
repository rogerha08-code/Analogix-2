/*
 * Supabase SIMULADO en memoria, solo para las pruebas rápidas (`npm test`): sin internet y sin base de datos.
 * Imita lo justo de Auth, de las tablas y de las funciones (place_order, check_purchase_code, submit_review…).
 * Las reglas reales (RLS, stock, reseñas) se prueban contra Postgres de verdad en src/integration.
 */
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Err = { message: string; code?: string } | null;
type Res = { data: any; error: Err }; // eslint-disable-line @typescript-eslint/no-explicit-any
type FakeUser = { id: string; email: string; password: string; confirmed: boolean; meta: Row };
type AuthCb = (event: string, session: { user: { id: string; email: string } } | null) => void;

export const FAKE_ADMIN = { email: "rogersavinon@gmail.com", password: "roger250" };

function fnv(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 5 + ((h >>> 0) % 16);
}

class Query implements PromiseLike<Res> {
  private op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private filters: ((r: Row) => boolean)[] = [];
  private payload: Row | Row[] | null = null;
  private onConflict = "";
  private orderBy: { col: string; asc: boolean } | null = null;
  private max: number | null = null;
  private window: [number, number] | null = null;
  private one: "none" | "maybe" | "single" = "none";
  private cols = "*";
  constructor(private f: FakeSupabase, private table: string) {}
  private selected = false;
  select(cols = "*") { this.cols = cols; this.selected = true; return this; }
  insert(p: Row | Row[]) { this.op = "insert"; this.payload = p; return this; }
  upsert(p: Row | Row[], o?: { onConflict?: string }) { this.op = "upsert"; this.payload = p; this.onConflict = o?.onConflict ?? ""; return this; }
  update(p: Row) { this.op = "update"; this.payload = p; return this; }
  delete() { this.op = "delete"; return this; }
  eq(c: string, v: unknown) { this.filters.push(r => r[c] === v); return this; }
  neq(c: string, v: unknown) { this.filters.push(r => r[c] !== v); return this; }
  in(c: string, v: unknown[]) { this.filters.push(r => v.includes(r[c])); return this; }
  order(c: string, o?: { ascending?: boolean }) { this.orderBy = { col: c, asc: o?.ascending !== false }; return this; }
  limit(n: number) { this.max = n; return this; }
  range(a: number, b: number) { this.window = [a, b]; return this; }
  maybeSingle() { this.one = "maybe"; return this; }
  single() { this.one = "single"; return this; }
  then<A = Res, B = never>(ok?: ((v: Res) => A | PromiseLike<A>) | null, no?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.run()).then(ok, no);
  }
  private shape(r: Row): Row {
    if (this.table === "orders" && this.cols.includes("order_items")) return { ...r, order_items: this.f.t("order_items").filter(i => i["order_code"] === r["code"]) };
    return { ...r };
  }
  private run(): Res {
    const rows = this.f.t(this.table);
    const match = (r: Row) => this.filters.every(fn => fn(r));
    let out: Row[] = [];
    if (this.op === "insert") {
      const list = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map(r => this.f.withDefaults(this.table, r));
      rows.push(...list); out = list;
    } else if (this.op === "upsert") {
      const key = this.onConflict || (this.table === "product_overrides" ? "product_id" : "id");
      for (const p of Array.isArray(this.payload) ? this.payload : [this.payload!]) {
        const i = rows.findIndex(r => r[key] === p[key]);
        if (i >= 0) { rows[i] = { ...rows[i], ...p }; out.push(rows[i]!); } else { const n = this.f.withDefaults(this.table, p); rows.push(n); out.push(n); }
      }
    } else if (this.op === "update") {
      out = rows.filter(match); out.forEach(r => Object.assign(r, this.payload));
    } else if (this.op === "delete") {
      out = rows.filter(match); this.f.tables[this.table] = rows.filter(r => !match(r));
      if (this.table === "orders") { const gone = new Set(out.map(o => o["code"])); this.f.tables["order_items"] = this.f.t("order_items").filter(i => !gone.has(i["order_code"])); this.f.tables["reviews"] = this.f.t("reviews").filter(v => !gone.has(v["order_code"])); }
    } else {
      out = rows.filter(match);
      if (this.orderBy) { const { col, asc } = this.orderBy; out = [...out].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1)); }
      if (this.window) out = out.slice(this.window[0], this.window[1] + 1);
      if (this.max !== null) out = out.slice(0, this.max);
    }
    const shaped = out.map(r => this.shape(r));
    if (this.one !== "none") return { data: shaped[0] ?? null, error: null };
    // En PostgREST, insert/upsert/update/delete devuelven filas solo si se pide .select(); si no, data es null.
    return { data: this.op === "select" || this.selected ? shaped : null, error: null };
  }
}

export class FakeSupabase {
  tables: Record<string, Row[]> = {};
  users: FakeUser[] = [];
  session: FakeUser | null = null;
  confirmEmails = false;
  private cbs = new Set<AuthCb>();
  constructor() { this.reset(); }

  reset() {
    this.tables = { profiles: [], admins: [], store_info: [], product_overrides: [], custom_products: [], product_sold: [], orders: [], order_items: [], reviews: [] };
    this.users = []; this.session = null; this.confirmEmails = false;
    this.createUser(FAKE_ADMIN.email, FAKE_ADMIN.password, { nombre: "Roger Savinon" }, true);
  }
  t(name: string) { return (this.tables[name] ??= []); }
  withDefaults(table: string, r: Row): Row {
    if (table === "reviews") return { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...r };
    if (table === "profiles") return { nombre: "", telefono: "", direccion: "", provincia: "", municipio: "", card_holder: null, card_last4: null, card_expiry: null, card_brand: null, consent_at: new Date().toISOString(), ...r };
    return { ...r };
  }

  /* ---- Auth ---- */
  private emit(event: string) { const s = this.session ? { user: { id: this.session.id, email: this.session.email } } : null; this.cbs.forEach(cb => cb(event, s)); }
  private createUser(email: string, password: string, meta: Row, confirmed: boolean) {
    const u: FakeUser = { id: crypto.randomUUID(), email: email.toLowerCase(), password, confirmed, meta };
    this.users.push(u);
    this.t("profiles").push(this.withDefaults("profiles", { id: u.id, correo: u.email, nombre: meta["nombre"] ?? "", telefono: meta["telefono"] ?? "" }));
    if (confirmed) this.promote(u);
    return u;
  }
  private promote(u: FakeUser) { if (u.email === FAKE_ADMIN.email && !this.t("admins").some(a => a["user_id"] === u.id)) this.t("admins").push({ user_id: u.id }); }
  /** Simula que el cliente pulsó el enlace del correo de confirmación. */
  confirm(email: string) { const u = this.users.find(x => x.email === email.toLowerCase()); if (u) { u.confirmed = true; this.promote(u); } }

  auth = {
    getSession: async () => ({ data: { session: this.session ? { user: { id: this.session.id, email: this.session.email } } : null }, error: null }),
    onAuthStateChange: (cb: AuthCb) => { this.cbs.add(cb); return { data: { subscription: { unsubscribe: () => { this.cbs.delete(cb); } } } }; },
    signUp: async ({ email, password, options }: { email: string; password: string; options?: { data?: Row } }) => {
      if (this.users.some(u => u.email === email.toLowerCase())) return { data: { user: null, session: null }, error: { message: "User already registered" } };
      const u = this.createUser(email, password, options?.data ?? {}, !this.confirmEmails);
      const user = { id: u.id, email: u.email, identities: [{}] };
      if (!u.confirmed) return { data: { user, session: null }, error: null };
      this.session = u; this.emit("SIGNED_IN");
      return { data: { user, session: { user } }, error: null };
    },
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const u = this.users.find(x => x.email === email.toLowerCase());
      if (!u || u.password !== password) return { data: { user: null, session: null }, error: { message: "Invalid login credentials" } };
      if (!u.confirmed) return { data: { user: null, session: null }, error: { message: "Email not confirmed" } };
      this.session = u; this.emit("SIGNED_IN");
      const user = { id: u.id, email: u.email };
      return { data: { user, session: { user } }, error: null };
    },
    signOut: async () => { this.session = null; this.emit("SIGNED_OUT"); return { error: null }; },
  };

  from(table: string) { return new Query(this, table); }

  /* ---- Funciones (RPC) ---- */
  async rpc(name: string, a: Row): Promise<Res> {
    const fail = (message: string): Res => ({ data: null, error: { message } });
    const uid = this.session?.id ?? null;
    if (name === "delete_my_account") {
      if (!uid) return fail("Inicia sesión");
      this.users = this.users.filter(u => u.id !== uid);
      for (const k of ["profiles", "admins"]) this.tables[k] = this.t(k).filter(r => (r["id"] ?? r["user_id"]) !== uid);
      this.t("orders").forEach(o => { if (o["user_id"] === uid) o["user_id"] = null; });
      return { data: null, error: null };
    }
    if (name === "place_order") return this.placeOrder(a, uid);
    if (name === "check_purchase_code") return { data: this.checkCode(a["p_code"], uid), error: null };
    if (name === "submit_review") return { data: this.submit(a, uid), error: null };
    return fail(`función desconocida: ${name}`);
  }
  stockOf(id: string) {
    const c = this.t("custom_products").find(r => r["id"] === id && r["stock"] != null);
    if (c) return Math.max(0, c["stock"]);
    const o = this.t("product_overrides").find(r => r["product_id"] === id && r["stock"] != null);
    if (o) return Math.max(0, o["stock"]);
    return Math.max(0, fnv(id) - (this.t("product_sold").find(r => r["product_id"] === id)?.["units"] ?? 0));
  }
  private placeOrder(a: Row, uid: string | null): Res {
    const fail = (message: string): Res => ({ data: null, error: { message } });
    if (!uid) return fail("Inicia sesión para finalizar tu compra");
    const items = a["p_items"] as Row[];
    if (!Array.isArray(items) || items.length === 0) return fail("El carrito está vacío");
    if (!String(a["p_customer"] ?? "").trim()) return fail("Escribe tu nombre");
    const need = new Map<string, { qty: number; name: string }>();
    let subtotal = 0;
    for (const i of items) {
      subtotal += i["qty"] * i["unit_dop"];
      const base = String(i["id"]).replace(/^admin-/, "");
      const cur = need.get(base) ?? { qty: 0, name: i["name"] };
      need.set(base, { qty: cur.qty + i["qty"], name: cur.name });
    }
    if (a["p_total_dop"] < subtotal) return fail("El total del pedido no es válido");
    const problems: string[] = [];
    for (const [id, n] of need) { const have = this.stockOf(id); if (n.qty > have) problems.push(have === 0 ? `${n.name} se agotó` : `De ${n.name} solo quedan ${have}`); }
    if (problems.length) return fail(problems.join(" · "));
    let code = "";
    do { code = `AX-${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`; } while (this.t("orders").some(o => o["code"] === code));
    const domicilio = a["p_delivery"] === "domicilio";
    this.t("orders").push({
      code, user_id: uid, customer: String(a["p_customer"]).trim(), correo: this.t("profiles").find(p => p["id"] === uid)?.["correo"] ?? null, telefono: a["p_telefono"] ?? "",
      direccion: domicilio ? a["p_direccion"] : "", provincia: domicilio ? a["p_provincia"] : "", municipio: domicilio ? a["p_municipio"] : "",
      delivery: a["p_delivery"], payment: a["p_payment"], status: "pendiente", total_dop: a["p_total_dop"], demo: false, created_at: new Date().toISOString(),
    });
    for (const i of items) this.t("order_items").push({ order_code: code, product_id: i["id"], name: i["name"], qty: i["qty"], unit_dop: i["unit_dop"], color: i["color"] || null, storage: i["storage"] || null });
    for (const [id, n] of need) {
      const c = this.t("custom_products").find(r => r["id"] === id && r["stock"] != null);
      const o = this.t("product_overrides").find(r => r["product_id"] === id && r["stock"] != null);
      if (c) c["stock"] = Math.max(0, c["stock"] - n.qty);
      else if (o) o["stock"] = Math.max(0, o["stock"] - n.qty);
      else { const s = this.t("product_sold").find(r => r["product_id"] === id); if (s) s["units"] += n.qty; else this.t("product_sold").push({ product_id: id, units: n.qty }); }
    }
    return { data: code, error: null };
  }
  private checkCode(raw: string, uid: string | null) {
    if (!uid) return { ok: false, error: "Inicia sesión para dejar tu reseña." };
    const m = /^AX-?(\d{8})$/.exec(String(raw ?? "").toUpperCase().replace(/\s+/g, ""));
    if (!m) return { ok: false, error: "El código tiene el formato AX-12345678" };
    const code = `AX-${m[1]}`;
    const order = this.t("orders").find(o => o["code"] === code);
    if (!order) return { ok: false, error: "No encontramos ese código. Revisa que esté bien escrito." };
    if (order["user_id"] !== uid) return { ok: false, error: "Ese código pertenece a otra cuenta." };
    const names = [...new Set(this.t("order_items").filter(i => i["order_code"] === code).map(i => i["name"] as string))];
    const products = names.filter(n => !this.t("reviews").some(r => r["order_code"] === code && r["product"] === n));
    if (!products.length) return { ok: false, error: "Ya dejaste tu reseña de todos los productos de esta compra." };
    return { ok: true, code, products };
  }
  private submit(a: Row, uid: string | null) {
    const c = this.checkCode(a["p_code"], uid) as Row;
    if (!c["ok"]) return c;
    if (!c["products"].includes(a["p_product"])) return { ok: false, error: "Elige un producto de tu compra." };
    if (!(a["p_rating"] >= 1 && a["p_rating"] <= 5)) return { ok: false, error: "Elige de 1 a 5 estrellas." };
    const text = String(a["p_text"] ?? "").trim().replace(/\s+/g, " ");
    if (text.length < 10) return { ok: false, error: "Escribe al menos 10 caracteres." };
    if (text.length > 300) return { ok: false, error: "Máximo 300 caracteres." };
    const parts = String(this.t("profiles").find(p => p["id"] === uid)?.["nombre"] ?? "").trim().split(/\s+/).filter(Boolean);
    const author = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]!.charAt(0).toUpperCase()}.` : parts[0] ?? "Cliente";
    const review = this.withDefaults("reviews", { order_code: c["code"], product: a["p_product"], rating: a["p_rating"], text, author, user_id: uid });
    this.t("reviews").push(review);
    return { ok: true, review };
  }
  /** Atajo para pruebas: crea un pedido de un cliente sin pasar por el checkout. */
  addOrder(o: { code: string; userId: string | null; items: string[] }) {
    this.t("orders").push({ code: o.code, user_id: o.userId, customer: "Cliente", correo: null, telefono: "", direccion: "", provincia: "", municipio: "", delivery: "tienda", payment: "contra-entrega", status: "pendiente", total_dop: 1, demo: false, created_at: new Date().toISOString() });
    for (const name of o.items) this.t("order_items").push({ order_code: o.code, product_id: name, name, qty: 1, unit_dop: 1, color: null, storage: null });
  }
  userId(email: string) { return this.users.find(u => u.email === email.toLowerCase())?.id ?? null; }
}

// Una sola instancia aunque las pruebas reinicien los módulos (vi.resetModules).
const g = globalThis as { __fakeSupabase?: FakeSupabase };
export const fake: FakeSupabase = (g.__fakeSupabase ??= new FakeSupabase());
