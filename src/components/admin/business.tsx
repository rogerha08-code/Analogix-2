import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_STORE_INFO, saveStoreInfo, useStoreInfo, type StoreInfo } from "@/lib/store-info";

const FIELDS: { key: keyof StoreInfo; label: string; placeholder?: string; area?: boolean; hint?: string }[] = [
  { key: "name", label: "Nombre del negocio" },
  { key: "about", label: "Quiénes somos", area: true, hint: "Separa los párrafos con una línea en blanco." },
  { key: "address", label: "Dirección de la tienda", placeholder: "Calle, sector, ciudad", hint: "También es la dirección de «Recogida en tienda» y se usa para el mapa." },
  { key: "hours", label: "Horario", area: true, hint: "Una línea por día o rango." },
  { key: "phone", label: "Teléfono", placeholder: "809-555-1234" },
  { key: "whatsapp", label: "WhatsApp", placeholder: "809-555-1234", hint: "Si lo pones, el formulario de contacto envía los mensajes por WhatsApp." },
  { key: "email", label: "Correo de contacto", placeholder: "ventas@mitienda.com" },
  { key: "instagram", label: "Instagram", placeholder: "@mitienda" },
  { key: "facebook", label: "Facebook", placeholder: "nombre de la página o enlace" },
];

/** Datos que se muestran en la página /contacto, el pie del inicio y la recogida en tienda. */
export function Business() {
  const current = useStoreInfo();
  const [form, setForm] = useState<StoreInfo>(current);
  const set = (k: keyof StoreInfo, v: string) => setForm(f => ({ ...f, [k]: v }));

  function save() {
    if (form.name.trim().length < 2 || form.address.trim().length < 5) { toast.error("Escribe el nombre y la dirección de la tienda"); return; }
    if (saveStoreInfo({ ...form, name: form.name.trim(), address: form.address.trim() })) toast.success("Datos del negocio guardados"); else toast.error("No se pudo guardar");
  }

  return (
    <div className="max-w-2xl space-y-5">
      <p className="text-base text-muted-foreground">Estos datos aparecen en la página <strong>Quiénes somos y contacto</strong>, en el pie del inicio y como lugar de recogida en el pago. Los campos vacíos no se muestran.</p>
      {FIELDS.map(f => (
        <div key={f.key}>
          <Label htmlFor={`biz-${f.key}`} className="text-base">{f.label}</Label>
          {f.area
            ? <Textarea id={`biz-${f.key}`} className="mt-2 text-base" rows={f.key === "about" ? 6 : 3} value={form[f.key]} onChange={e => set(f.key, e.target.value)} />
            : <Input id={`biz-${f.key}`} className="mt-2 h-12 text-base" value={form[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} />}
          {f.hint && <p className="mt-1 text-sm text-muted-foreground">{f.hint}</p>}
        </div>
      ))}
      <div className="flex gap-2">
        <Button size="lg" onClick={save}><Save /> Guardar datos</Button>
        <Button size="lg" variant="ghost" onClick={() => setForm(DEFAULT_STORE_INFO)}>Restaurar textos de ejemplo</Button>
      </div>
    </div>
  );
}
