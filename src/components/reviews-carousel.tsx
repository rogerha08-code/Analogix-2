import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";

export type ReviewCard = { id: string; model: string; author: string; rating: number; text: string; verified?: boolean };
type Api = NonNullable<Parameters<NonNullable<React.ComponentProps<typeof Carousel>["setApi"]>>[0]>;

/** Carrusel de reseñas: avanza solo, se pausa al pasar el cursor o enfocar, y respeta "reducir movimiento". */
export function ReviewsCarousel({ reviews }: { reviews: readonly ReviewCard[] }) {
  const [api, setApi] = useState<Api>();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!api) return;
    const sync = () => setIndex(api.selectedScrollSnap());
    sync();
    api.on("select", sync).on("reInit", sync);
    return () => { api.off("select", sync); api.off("reInit", sync); };
  }, [api]);

  useEffect(() => {
    if (!api || paused || reviews.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => api.scrollNext(), 5500);
    return () => window.clearInterval(timer);
  }, [api, paused, reviews.length]);

  const prev = useCallback(() => api?.scrollPrev(), [api]);
  const next = useCallback(() => api?.scrollNext(), [api]);
  const dots = api ? api.scrollSnapList().length : 0;

  return <div role="region" aria-roledescription="carrusel" aria-label="Reseñas de clientes" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <Carousel setApi={setApi} opts={{ loop: reviews.length > 3, align: "start" }}>
      <CarouselContent className="-ml-5">
        {reviews.map(review => <CarouselItem key={review.id} className="basis-full pl-5 md:basis-1/2 lg:basis-1/3">
          <article className="flex h-full flex-col rounded-lg border border-border bg-card p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1" aria-label={`${review.rating} de 5 estrellas`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < review.rating ? "fill-primary text-primary" : "text-muted-foreground"}`} />)}</div>
              {review.verified && <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary"><BadgeCheck className="size-3" /> Compra verificada</span>}
            </div>
            <h3 className="mt-4 font-semibold">{review.model}</h3>
            <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">“{review.text}”</p>
            <p className="mt-5 text-sm font-medium">{review.author}</p>
          </article>
        </CarouselItem>)}
      </CarouselContent>
    </Carousel>
    {reviews.length > 1 && <div className="mt-6 flex items-center justify-between gap-4">
      <div className="flex flex-wrap gap-2" aria-hidden>{Array.from({ length: dots }, (_, i) => <button key={i} type="button" tabIndex={-1} onClick={() => api?.scrollTo(i)} className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-primary" : "w-2 bg-muted hover:bg-muted-foreground"}`} />)}</div>
      <div className="flex gap-2"><Button type="button" variant="outline" size="icon" onClick={prev} aria-label="Reseña anterior"><ChevronLeft /></Button><Button type="button" variant="outline" size="icon" onClick={next} aria-label="Reseña siguiente"><ChevronRight /></Button></div>
    </div>}
  </div>;
}
