import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowLeft, BarChart3, ClipboardList, LogOut, Package, ShieldCheck, Settings as SettingsIcon, Store, Tag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandLogo } from "@/components/brand-logo";
import { Offers } from "@/components/admin/offers";
import { Orders } from "@/components/admin/orders";
import { Overview } from "@/components/admin/overview";
import { Products } from "@/components/admin/products";
import { Settings } from "@/components/admin/settings";
import { Business } from "@/components/admin/business";
import { buildRows, categoryLookup } from "@/lib/admin-registry";
import { useAdminData } from "@/lib/admin-store";
import { isAdmin, logoutUser, useAccount } from "@/lib/account";
import { generateDemoSales, replaceDemoSales, useSales } from "@/lib/sales";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Panel de administrador | AnalogixTech" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: AdminPage,
});

function AdminPage() {
  const { user, ready } = useAccount(); // `ready`: ya se leyó la sesión (evita el parpadeo de "sin acceso")

  if (!ready) return <main className="grid min-h-screen place-items-center text-base text-muted-foreground">Verificando acceso…</main>;
  if (!isAdmin(user)) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="max-w-sm text-center">
          <ShieldCheck className="mx-auto size-10 text-muted-foreground" />
          <h1 className="mt-3 text-xl font-semibold">Acceso restringido</h1>
          <p className="mt-2 text-base text-muted-foreground">Esta zona es solo para administradores. {user ? "Tu cuenta no tiene permiso." : "Inicia sesión con una cuenta de administrador."}</p>
          <div className="mt-5 flex justify-center gap-2">
            {!user && <Button asChild><Link to="/cuenta">Iniciar sesión</Link></Button>}
            <Button asChild variant="outline"><Link to="/"><ArrowLeft /> Volver a la tienda</Link></Button>
          </div>
        </div>
      </main>
    );
  }
  return <Dashboard email={user!.correo} />;
}

function Dashboard({ email }: { email: string }) {
  const data = useAdminData();
  const sales = useSales();
  const rows = useMemo(() => buildRows(data), [data]);
  const categoryOf = useMemo(() => categoryLookup(data), [data]);

  function loadDemo() {
    // Mezcla productos de varias categorías (los primeros de la lista se "venden" más).
    const byCat = new Map<string, typeof rows>();
    for (const r of rows) if (r.priceDop && !r.hidden && r.category !== "inicio" && r.image) byCat.set(r.category, [...(byCat.get(r.category) ?? []), r]);
    const mixed: typeof rows = [];
    for (let i = 0; i < 2; i++) for (const list of byCat.values()) { const r = list[i * 3]; if (r) mixed.push(r); }
    replaceDemoSales(generateDemoSales(mixed.map(r => ({ id: r.id, name: r.name, priceDop: r.priceDop! }))));
    toast.success("Ventas de ejemplo cargadas");
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <Link to="/" aria-label="Ir a la tienda"><BrandLogo className="h-8 w-auto" /></Link>
          <span className="hidden items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary sm:inline-flex"><ShieldCheck className="size-3.5" /> Panel de administrador</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-base text-muted-foreground md:inline">{email}</span>
            <Button asChild variant="outline" size="sm"><Link to="/"><ArrowLeft /> Ver tienda</Link></Button>
            <Button variant="ghost" size="sm" onClick={() => { logoutUser(); toast.info("Sesión cerrada"); }}><LogOut /> Salir</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 text-base">
        <h1 className="mb-1 text-3xl font-bold tracking-tight">Panel de administrador</h1>
        <p className="mb-5 text-base text-muted-foreground">Gestiona productos, precios, ofertas y mira cómo van las ventas.</p>
        <Tabs defaultValue="resumen">
          <TabsList className="mb-5 h-auto flex-wrap">
            <TabsTrigger className="px-4 py-2 text-base" value="resumen"><BarChart3 className="mr-1.5 size-4" />Resumen</TabsTrigger>
            <TabsTrigger className="px-4 py-2 text-base" value="productos"><Package className="mr-1.5 size-4" />Productos</TabsTrigger>
            <TabsTrigger className="px-4 py-2 text-base" value="ofertas"><Tag className="mr-1.5 size-4" />Ofertas</TabsTrigger>
            <TabsTrigger className="px-4 py-2 text-base" value="pedidos"><ClipboardList className="mr-1.5 size-4" />Pedidos</TabsTrigger>
            <TabsTrigger className="px-4 py-2 text-base" value="negocio"><Store className="mr-1.5 size-4" />Mi negocio</TabsTrigger>
            <TabsTrigger className="px-4 py-2 text-base" value="ajustes"><SettingsIcon className="mr-1.5 size-4" />Ajustes</TabsTrigger>
          </TabsList>
          <TabsContent value="resumen"><Overview sales={sales} rows={rows} categoryOf={categoryOf} onDemo={loadDemo} /></TabsContent>
          <TabsContent value="productos"><Products rows={rows} /></TabsContent>
          <TabsContent value="ofertas"><Offers rows={rows} /></TabsContent>
          <TabsContent value="pedidos"><Orders sales={sales} /></TabsContent>
          <TabsContent value="negocio"><Business /></TabsContent>
          <TabsContent value="ajustes"><Settings sales={sales} onDemo={loadDemo} /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
