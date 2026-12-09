import { ScrollText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CONSENT_SECTIONS } from "@/lib/account";

/** Ventana con el aviso de responsabilidad y consentimiento. Con `onAccept` muestra el botón "Acepto". */
export function ConsentDialog({ open, onOpenChange, onAccept }: { open: boolean; onOpenChange: (open: boolean) => void; onAccept?: () => void }) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="flex max-h-[90svh] w-[calc(100%-1.5rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-2xl">
      <DialogHeader className="border-b border-border px-6 pb-4 pt-6 text-left">
        <p className="flex items-center gap-2 text-xs font-semibold text-primary"><ScrollText className="size-4" /> DOCUMENTO LEGAL</p>
        <DialogTitle className="mt-2 font-display text-xl leading-normal md:text-2xl">Aviso de responsabilidad y consentimiento</DialogTitle>
        <DialogDescription>Léelo con calma. Puedes desplazarte para ver todo el contenido.</DialogDescription>
      </DialogHeader>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6" tabIndex={0} aria-label="Texto del aviso">
        {CONSENT_SECTIONS.map((s, i) => <section key={s.title}>
          <h3 className="flex items-baseline gap-3 text-sm font-semibold"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/15 text-xs text-primary">{i + 1}</span>{s.title}</h3>
          <div className="mt-2 space-y-2 pl-9">{s.paragraphs.map(p => <p key={p} className="text-sm leading-6 text-muted-foreground">{p}</p>)}</div>
        </section>)}
      </div>
      <DialogFooter className="flex-col gap-2 border-t border-border bg-card px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0 text-primary" /> Tu información se trata con confidencialidad.</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{onAccept ? "Cancelar" : "Cerrar"}</Button>
          {onAccept && <Button onClick={() => { onAccept(); onOpenChange(false); }}>Acepto el aviso</Button>}
        </div>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
