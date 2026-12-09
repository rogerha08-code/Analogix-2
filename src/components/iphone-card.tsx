import type { ReactNode } from "react";
import { ArrowUpRight, Smartphone, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { IPhone } from "@/lib/iphone-filters";
import { isIPhoneOffer } from "@/lib/iphone-filters";
import { formatPrice } from "@/lib/currency";
import { hasStorageTiers } from "@/lib/storage-pricing";
import { StockBadge } from "@/components/stock-badge";

export function IPhoneCard({ phone, onSelect, brand = "APPLE", placeholder, spec }: { phone: IPhone; onSelect: (phone: IPhone) => void; brand?: string; placeholder?: ReactNode; spec?: string }) {
  const offer = isIPhoneOffer(phone);
  return (
    <article className={`iphone-reveal product-card group flex h-full flex-col ${offer ? "product-card-offer" : ""}`} data-iphone-card>
      {offer && <span className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-xs font-bold text-primary-foreground"><Flame className="size-3" /> OFERTA −{Math.round((1 - (phone.price ?? 0) / (phone.oldPrice ?? 1)) * 100)}%</span>}
      <div className="card-outline" aria-hidden="true"><svg width="100%" height="100%" preserveAspectRatio="none"><rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="8" pathLength="100" /></svg></div>
      <Button variant="ghost" className="iphone-image-stage h-60 w-full rounded-b-none p-6 hover:bg-transparent" aria-label={`Ver ${phone.name}`} onClick={() => onSelect(phone)}>
        {phone.image ? <img src={phone.image} alt={phone.name} className="h-full w-full object-contain transition-transform duration-500 group-hover:-translate-y-2" loading="lazy" decoding="async" width="400" height="400" /> : (placeholder ?? <Smartphone className="size-20 text-muted-foreground" />)}
      </Button>
      <div className="flex flex-1 flex-col px-5 pb-5">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">{brand}</p>
        <h3 className="text-xl font-semibold">{phone.name}</h3>
        <p className="mt-3 min-h-10 text-xs leading-5 text-muted-foreground">{spec ?? ([phone.chip, phone.screen ? `${phone.screen}″` : null, phone.fiveG ? "5G" : null].filter(Boolean).join(" · ") || "Características por confirmar")}</p>
        <StockBadge id={phone.id} className="mt-3 text-xs" />
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
          <div><span className="text-lg font-semibold">{phone.price === null ? "Precio por confirmar" : `${hasStorageTiers(phone) ? "Desde " : ""}${formatPrice(phone.price)}`}</span>{offer && <span className="ml-2 text-xs text-muted-foreground line-through">{phone.oldPrice === null ? "" : formatPrice(phone.oldPrice)}</span>}</div>
          <Button size="icon" variant="outline" onClick={() => onSelect(phone)} aria-label={`Elegir ${phone.name}`} title={`Elegir ${phone.name}`}><ArrowUpRight /></Button>
        </div>
      </div>
    </article>
  );
}