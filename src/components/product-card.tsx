import { ArrowUpRight, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice, type Product } from "@/lib/catalog";
import { StockBadge } from "@/components/stock-badge";

function OfferBadge() {
  return (
    <div className="offer-badge" aria-label="Oferta">
      <svg viewBox="0 0 120 115" className="h-full w-full" aria-hidden="true">
        <path d="M8 47 22 28 66 25C69 13 74 7 79 6c-3 9-5 17 1 17 7 0 10-15 10-20 10 11 15 25 9 34l12 14-4 43-47 14L9 91Z" fill="currentColor" stroke="var(--foreground)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="22" cy="57" r="5" fill="var(--card)" stroke="var(--foreground)" strokeWidth="2" />
      </svg>
      <span>OFERTA</span>
    </div>
  );
}

export function ProductCard({ product, offer = false, onSelect, onAdd }: { product: Product; offer?: boolean; onSelect: (product: Product) => void; onAdd?: (product: Product) => void }) {
  return (
    <article className={`product-card group ${offer ? "product-card-offer" : ""}`}>
      <div className="card-outline" aria-hidden="true">
        <svg width="100%" height="100%" preserveAspectRatio="none">
          <rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="8" pathLength="100" />
        </svg>
      </div>
      {offer && <OfferBadge />}
      <div className="product-stage">
        <span className="product-platform" aria-hidden="true" />
        <img src={product.image} alt={product.name} width="704" height="944" loading="lazy" className="product-photo" />
      </div>
      <div className="relative z-10 px-6 pb-6">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">{product.brand}</p>
        <h3 className="text-xl font-semibold">{product.name}</h3>
        <StockBadge id={product.id} className="mt-3 text-xs" />
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="flex flex-col">
            {product.oldPrice && <span className="text-xs text-muted-foreground line-through">{formatPrice(product.oldPrice)}</span>}
            <span className={`text-lg font-bold ${offer ? "text-primary" : ""}`}>{product.storage && product.storage.length > 1 ? "Desde " : ""}{formatPrice(product.price)}</span>
          </span>
          <span className="flex shrink-0 gap-2">
            {onAdd && (
              <Button size="icon" variant={offer ? "default" : "outline"} onClick={() => onAdd(product)} aria-label={`Añadir ${product.name} al carrito`} title={`Añadir ${product.name} al carrito`}>
                <ShoppingCart />
              </Button>
            )}
            <Button size="icon" variant="outline" onClick={() => onSelect(product)} aria-label={`${offer ? "Ver oferta de" : "Ver"} ${product.name}`} title={`Ver ${product.name}`}>
              <ArrowUpRight />
            </Button>
          </span>
        </div>
      </div>
    </article>
  );
}