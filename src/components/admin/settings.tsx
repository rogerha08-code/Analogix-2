import { useRef } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/admin-actions";
import { exportAdminBackup, importAdminBackup, resetAdminData } from "@/lib/admin-store";
import { clearAllSales, clearDemoSales, type Sale } from "@/lib/sales";

export function Settings({ sales, onDemo }: { sales: Sale[]; onDemo: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const hasDemo = sales.some(s => s.demo);

  async function restore(f: File | undefined) {
    if (!f) return;
    const r = importAdminBackup(await f.text());
    if (r.ok) toast.success("Copia restaurada"); else toast.error(r.error);
    if (file.current) file.current.value = "";
  }

  const box = "rounded-xl border border-border bg-card p-4";
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={box}>
        <h3 className="mb-1 text-base font-semibold">Copia de seguridad</h3>
        <p className="mb-3 text-base text-muted-foreground">Descarga tus cambios (precios, ofertas, productos nuevos) o restáuralos cuando quieras (por ejemplo, después de un error).</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => downloadFile(`analogix-admin-${new Date().toISOString().slice(0, 10)}.json`, exportAdminBackup(), "application/json")}><Download /> Descargar copia</Button>
          <Button variant="outline" onClick={() => file.current?.click()}><Upload /> Restaurar copia</Button>
          <input ref={file} type="file" accept="application/json" className="hidden" aria-label="Archivo de copia" onChange={e => void restore(e.target.files?.[0])} />
        </div>
      </section>

      <section className={box}>
        <h3 className="mb-1 text-base font-semibold">Datos de ejemplo</h3>
        <p className="mb-3 text-base text-muted-foreground">Ventas ficticias de 60 días para ver los gráficos. Las ventas reales nunca se borran al quitar los ejemplos.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onDemo}>{hasDemo ? "Regenerar ejemplos" : "Cargar ejemplos"}</Button>
          {hasDemo && <Button variant="outline" onClick={() => { clearDemoSales(); toast.success("Ejemplos eliminados"); }}>Quitar ejemplos</Button>}
        </div>
      </section>

      <section className={`${box} border-destructive/40`}>
        <h3 className="mb-1 text-base font-semibold text-destructive">Zona de riesgo</h3>
        <p className="mb-3 text-base text-muted-foreground">Estas acciones no se pueden deshacer (descarga una copia antes).</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => { if (confirm("¿Restaurar todos los precios, ofertas y productos a los originales?")) { resetAdminData(); toast.success("Catálogo restaurado"); } }}><RotateCcw /> Restaurar catálogo original</Button>
          <Button variant="outline" className="text-destructive" onClick={() => { if (confirm("¿Borrar TODAS las ventas y pedidos guardados? También se borrarán las reseñas de clientes ligadas a esos pedidos.")) { clearAllSales(); toast.success("Ventas borradas"); } }}>Borrar todas las ventas</Button>
        </div>
      </section>
    </div>
  );
}
