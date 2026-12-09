import { useState, useSyncExternalStore } from "react";
import { useRouter } from "@tanstack/react-router";
import { createPortal } from "react-dom";
import { ShoppingCart, Trash2, Plus, Minus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CheckoutDialog } from "@/components/checkout-dialog";
import type { IPhone } from "@/lib/iphone-filters";
import { formatPrice } from "@/lib/currency";
import { storagePrice } from "@/lib/storage-pricing";
import { useAccount } from "@/lib/account";
import { baseId, findStockProblems, getStock, useAdminData, stockOf } from "@/lib/admin-store";

export type PhoneCartItem = { key: string; id: string; name: string; image: string | null; price: number; color: string; storage: string; qty: number };

const KEY = "analogix-phone-cart";
let items: PhoneCartItem[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const empty: PhoneCartItem[] = [];

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { items = JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { items = []; }
}
function set(next: PhoneCartItem[]) {
  items = next;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignore */ }
  listeners.forEach(l => l());
}
function subscribe(l: () => void) { load(); listeners.add(l); return () => listeners.delete(l); }

/** Unidades de un producto que ya están en el carrito (todas sus variantes de color/almacenamiento). */
const inCart = (id: string) => items.filter(i => baseId(i.id) === baseId(id)).reduce((n, i) => n + i.qty, 0);

/** Cuántas unidades se pueden añadir según el stock. Avisa al cliente si no hay o si se queda corto. */
function allowedToAdd(id: string, name: string, want: number) {
  const stock = getStock(id);
  if (stock <= 0) { toast.error(`${name} está agotado`); return 0; }
  const room = stock - inCart(id);
  if (room <= 0) { toast.error(`Ya tienes en el carrito todas las unidades disponibles de ${name} (${stock})`); return 0; }
  if (want > room) { toast.warning(`Solo hay ${stock} unidades de ${name}: se añadieron ${room}`); return room; }
  return want;
}

export function usePhoneCart() {
  const cart = useSyncExternalStore(subscribe, () => { load(); return items; }, () => empty);
  return {
    cart,
    add(phone: IPhone, color: string, storage: string, qty = 1) {
      if (phone.price === null) { toast.error("Precio por confirmar: no se puede añadir todavía"); return; }
      qty = allowedToAdd(phone.id, phone.name, qty);
      if (qty === 0) return;
      const key = `${phone.id}|${color}|${storage}`;
      const price = storagePrice(phone, storage).price ?? phone.price; // el precio cambia según el almacenamiento elegido
      const found = items.find(i => i.key === key);
      set(found ? items.map(i => i.key === key ? { ...i, qty: i.qty + qty } : i) : [...items, { key, id: phone.id, name: phone.name, image: phone.image, price, color, storage, qty }]);
      toast.success(`${phone.name} añadido al carrito`);
    },
    addItem(it: { id: string; name: string; image: string | null; price: number; color: string; storage?: string }, qty = 1) {
      qty = allowedToAdd(it.id, it.name, qty);
      if (qty === 0) return;
      const storage = it.storage ?? "";
      const key = `${it.id}|${it.color}|${storage}`;
      const found = items.find(i => i.key === key);
      set(found ? items.map(i => i.key === key ? { ...i, qty: i.qty + qty } : i) : [...items, { ...it, key, storage, qty }]);
      toast.success(`${it.name} añadido al carrito`);
    },
    change(key: string, d: number) {
      const it = items.find(i => i.key === key);
      if (it && d > 0 && inCart(it.id) + d > getStock(it.id)) { toast.warning(`Solo hay ${getStock(it.id)} unidades de ${it.name}`); return; }
      set(items.map(i => i.key === key ? { ...i, qty: i.qty + d } : i).filter(i => i.qty > 0));
    },
    remove(key: string) { set(items.filter(i => i.key !== key)); },
    clear() { set([]); },
  };
}

const money = (n: number) => formatPrice(n);
const storageLabel = (s: string) => !s ? "" : s === "1024" ? "1 TB" : `${s} GB`;

export function PhoneCartButton() {
  const { cart, change, remove, clear } = usePhoneCart();
  const { user } = useAccount();
  const router = useRouter({ warn: false });
  const admin = useAdminData(); // vuelve a calcular el stock cuando cambia
  const problems = findStockProblems(cart);
  const [open, setOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const count = cart.reduce((n, i) => n + i.qty, 0);
  const total = cart.reduce((n, i) => n + i.qty * i.price, 0);
  return <>
    <Button variant="outline" className="relative" onClick={() => setOpen(true)} aria-label="Abrir carrito">
      <ShoppingCart /><span className="hidden sm:inline">Carrito</span>
      {count > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">{count}</span>}
    </Button>
    {open && typeof document !== "undefined" && createPortal(<div className="fixed inset-0 z-50">
      <button aria-label="Cerrar carrito" className="absolute inset-0 bg-background/85 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <aside className="cart-panel absolute right-0 top-0 flex h-dvh w-full max-w-md flex-col border-l border-border bg-card">
        <div className="flex items-center justify-between border-b border-border p-5">
          <h2 className="flex items-center gap-2 font-display text-lg"><ShoppingCart size={20} /> Tu carrito</h2>
          <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Cerrar"><X /></Button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {cart.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">Tu carrito está vacío.</p> :
            <ul className="space-y-4">{cart.map(i => <li key={i.key} className="flex gap-4 rounded-lg border border-border p-3">
              {i.image && <img src={i.image} alt={i.name} className="h-20 w-16 object-contain" />}
              <div className="flex-1">
                <p className="font-semibold">{i.name}</p>
                <p className="text-xs text-muted-foreground">{i.color}{i.storage ? ` · ${storageLabel(i.storage)}` : ""}</p>
                <p className="mt-1 text-sm font-semibold">{money(i.price * i.qty)}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Button size="icon" variant="outline" className="size-7" onClick={() => change(i.key, -1)} aria-label="Quitar uno"><Minus /></Button>
                  <span className="w-6 text-center text-sm">{i.qty}</span>
                  <Button size="icon" variant="outline" className="size-7" disabled={inCart(i.id) >= stockOf(i.id, admin)} onClick={() => change(i.key, 1)} aria-label="Añadir uno"><Plus /></Button>
                  <Button size="icon" variant="ghost" className="ml-auto size-7" onClick={() => remove(i.key)} aria-label="Eliminar"><Trash2 /></Button>
                </div>
              </div>
            </li>)}</ul>}
        </div>
        <div className="border-t border-border p-5">
          <div className="mb-4 flex justify-between text-lg font-semibold"><span>Total</span><span>{money(total)}</span></div>
          {!user && cart.length > 0 && <p className="mb-3 text-center text-sm text-muted-foreground">Necesitas una cuenta para comprar.</p>}
          {problems.length > 0 && <p className="mb-3 text-center text-sm text-destructive" role="alert">{problems.map(p => p.available === 0 ? `${p.name} está agotado` : `De ${p.name} solo quedan ${p.available}`).join(" · ")}. Ajusta tu carrito para continuar.</p>}
          <Button className="w-full" size="lg" disabled={cart.length === 0 || problems.length > 0} onClick={() => {
            setOpen(false);
            if (!user) { toast.error("Inicia sesión o crea tu cuenta para finalizar la compra"); if (router) void router.navigate({ to: "/cuenta" }); else window.location.assign("/cuenta"); return; }
            setCheckout(true);
          }}>{user ? "Finalizar compra" : "Iniciar sesión para comprar"}</Button>
        </div>
      </aside>
    </div>, document.body)}
    <CheckoutDialog open={checkout} onOpenChange={setCheckout} cart={cart} onPaid={clear} />
  </>;
}
