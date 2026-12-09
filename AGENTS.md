<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules

- Theme colors live only as semantic oklch tokens in `src/styles.css` (`:root`); components must use semantic utilities (`bg-background`, `text-primary`, `border-border`, …) so a palette change touches one file.
- Keep the shared phone catalog in a browser-safe data module and render featured/offered phones through one ProductCard component so model details and visual interactions stay consistent.
- Keep product photos in public/images with local paths for portable ZIP deliveries; preserve transparent cutouts so the existing floating presentation remains unchanged.
- Keep the dedicated iPhone catalog and pure filter logic separate from the legacy home catalog; source manufacturer specifications and explicitly label sample commercial values and fictional testimonials so they cannot be mistaken for verified store data.
- Use one shared IntersectionObserver for category card reveals and disconnect after reveal; reduced-motion users see content without transitions to keep large catalogs inexpensive to render.
- Keep the iPhone category at its own `/iphones` route with route-specific metadata and TanStack links back home so navigation and sharing work independently of the home carousel.
- Keep Samsung model data and series filters in their own browser-safe modules at `/samsung`; reuse the category card and search controls through brand/category props so both catalogs preserve consistent interactions without changing iPhone behavior.
