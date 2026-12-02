# RacketBrief — Neon Notes (Round 1)

## What was built

All pages and systems requested in `NEON-BRIEF.md` are implemented inside `/workspace/racketbrief/app` using Next.js 16 (App Router, TypeScript, `src/`), Tailwind CSS v4, `motion`, `lucide-react`, and Playwright e2e specs:

1. **Data & Engine Integration (`src/lib/catalogue.ts`, `src/lib/slim.ts`, `src/lib/feelBreakdown.ts`, `src/lib/format.ts`)**
   - Imports `@engine/*` (`../engine/*`) directly with `turbopack.root` and `outputFileTracingRoot` pointed at `/workspace/racketbrief`.
   - Reads `../data/catalogue/rackets.json` at build/request time on the server, automatically falling back to `../data/catalogue/rackets.sample.json` until `rackets.json` exists. Checks file `mtimeMs` so live updates from Builder's pipeline are picked up immediately without restarting.
   - Separates full `Racket` provenance data (server-only) from a compact `SlimRacket` browser index (`src/lib/slim.ts`) so client bundles stay lean even with 1,000+ rackets.
   - `isExcludedSlim()` mirrors `engine/engine.ts`'s `exclusion()` rules 1:1 for the live `"N UK-stocked rackets match"` quiz counter.
   - `recommend()` runs on the server on `/results` and `/rackets/[id]`, and its returned `picks` array is rendered in exact engine order with zero client-side re-scoring or reordering.

2. **Visual Design System & Motion (`src/app/globals.css`, `src/components/*`)**
   - Editorial-athletic UK padel aesthetic: Deep Midnight Court Blue, Warm Alabaster light canvas, Floodlit Obsidian dark canvas, and Electric Padel Volt (`#C4F82A` / `#CCFF33`) paired with AA-verified contrast ink in both themes.
   - Self-hosted fonts via `next/font/google` (`Bricolage Grotesque`, `Plus Jakarta Sans`, `JetBrains Mono`) — zero runtime external CDN calls.
   - No-flash system-default dark/light theme toggle (`ThemeProvider` + inline head init script).
   - Custom geometric SVG `BrandMark` and favicon (`src/app/icon.svg`).
   - Bespoke **generated SVG racket silhouettes** (`src/components/RacketVisual.tsx`) with distinct geometry and drilled hole matrices for `round`, `teardrop`, `hybrid`, and `diamond`, curated brand colourways, subtle carbon weave shimmer, and `rough_sand` / `rough_3d` surface textures. Displays `imageUrl` **only** when `NEXT_PUBLIC_SOURCE_IMAGES === "1"`.
   - Spring micro-interactions via `motion` wrapped in `<MotionConfig reducedMotion="user">`: quiz directional transitions, staggered result entrances, animated fit dots, spring feel bars with target ticks, pointer-driven 3D hover tilt cards, and a persistent floating Compare Dock (`CompareProvider`).

3. **Pages Implemented**
   - `/` (`src/app/page.tsx`): Hero, live UK snapshot deck, 3 tactile entry cards (`Buying my first racket`, `Ready to upgrade`, `Like my racket`), catalogue trust strip, and browse-by-shape links.
   - `/find/[path]` (`src/app/find/[path]/page.tsx`, `src/components/QuizFlow.tsx`): All 3 paths (`first` 4 taps, `upgrade` 6 taps, `like` fuzzy search + keep/change + budget/arm), one question per screen, progress bar, keyboard shortcuts (`1–6`, `Enter`, `Esc`), live UK-stocked match counter, and `FeelWordTooltip` explanations (`FEEL_WORDS[*].plain` + `.caveat`).
   - `/results` (`src/app/results/page.tsx`, `src/components/ResultsView.tsx`): Server-scored picks (max 5), role badges, fit dots, plain-English spec chips, "Why it fits" / "What you give up", feel bars with target ticks, confidence & "Sources disagree" badges, best UK price + ships-from badge + expandable other prices, quick tweak bar (`Lighter`, `Softer`, `More power`, `Cheaper`), "Don't buy yet" banner, Web Share / copy URL, print stylesheet (`@media print`), compare toggle, and collapsible `filteredOut` breakdown.
   - `/compare` (`src/app/compare/page.tsx`, `src/components/CompareView.tsx`): Up to 4 rackets side by side with sticky header & sticky label column, horizontal mobile scroll, full spec provenance links & checked dates, `"Not published"` unknowns, conflict highlights, feel bars, feel words, retailer prices, and built-in fuzzy racket adder.
   - `/rackets` (`src/app/rackets/page.tsx`, `src/components/CatalogueBrowser.tsx`): Paginated (24/page) catalogue over `SlimRacket[]` with full URL-synced filters (search, brand, year, shape, balance, weight range, face, core, surface, level, audience, price range, UK in stock, touch) and 7 sort modes.
   - `/rackets/[id]` (`src/app/rackets/[id]/page.tsx`): Statically generated via `generateStaticParams()`, hero + price callout, rule-by-rule feel breakdown showing exact `RULES` contributions, full provenance spec table with conflicts, price table, and `Similar rackets` powered by `recommend({ path: "like", likedId, keep: [] })`.
   - `/how-we-rank` (`src/app/how-we-rank/page.tsx`): Dynamically renders `RULES`, `WEIGHTS`, `FEEL_WORDS`, `FEEL_MODEL_VERSION`, and `ENGINE_VERSION` as readable tables and cards with the "Spec-based approximation, not lab-tested" caveat.
   - `/about` (`src/app/about/page.tsx`) & `/disclosure` (`src/app/disclosure/page.tsx`): Plain British English independence statement, verbatim ASA-style disclosure, zero-tracking / URL-state privacy note, and global footer on every page.

## Decisions Made

- **Server-side `recommend()` on `/results`**: Rather than shipping full `Racket[]` JSON to the browser for results, `/results` runs `recommend()` in the Server Component and sends only the max-5 picks (plus `likedRacket` when present). Quick tweaks update the URL via `router.push()`, keeping the URL the single source of truth and keeping JS payloads tiny when the catalogue grows to 1,000+ rackets.
- **Slim index parity with engine exclusions**: `src/lib/slim.ts` mirrors `exclusion()` exactly on `SlimRacket[]` (~200 bytes/racket) so the quiz live counter is instantaneous without downloading full provenance/price arrays.
- **Similar rackets fallback on tiny sample data**: On `/rackets/[id]`, `recommend({ path: "like", likedId, keep: [] })` is called with default UK stock filtering first; if 0 picks return (e.g. in a minimal sample), it retries with `ukStockOnly: false` and labels the section transparently.
- **Compare state**: Stored in `sessionStorage` for the floating Compare Dock across browsing sessions, while `/compare?ids=...` remains 100% URL-driven and shareable (zero cookies, zero tracking).

## Builder Update Adaptation

- **`CoreType` (`foam` & `eva`)**: Mapped `"foam"` → `"Foam (hardness not stated)"` and `"eva"` → `"EVA (hardness not stated)"` in `src/lib/format.ts`, and updated `src/lib/feelBreakdown.ts` to explain when core hardness is unstated.
- **`Profile.audience` (`adult | any | women | junior`)**: Default remains `"adult"` (unisex only). Added interactive chips (`Show women's models` → `any`, `Women's` → `women`, `Junior` → `junior`) to `/find/[path]`, `/results`, and `/results/all`, with `isExcludedSlim()` in `src/lib/slim.ts` mirroring `engine/engine.ts`.
- **`rankAll`, `familyKey`, `movesToward`**: Added `/results/all` (`src/app/results/all/page.tsx` + `src/components/RankedListView.tsx`) linked from under the top 5 picks ("See the full ranked list (N)"), displaying every eligible racket in exact `rankAll` order, marking Top 5 shortlist roles, same-family models (`familyKey`), and tweak satisfaction (`movesToward`).
- **Absolute `Pick.fit`**: `FitDots` now labels scores as `Fit` (1–5 dots) with an accessible tooltip explaining the absolute mean-axis-distance formula.
- **Null specs & interactive conflict popovers**: Audited all spec cells across `/rackets`, `/rackets/[id]`, `/compare`, `/results`, and `/results/all` to render `"Not published"` cleanly for null specs, and added `ConflictPopover` (`src/components/ConflictPopover.tsx`) so any spec with `conflict[]` displays a compact `"Sources disagree"` marker whose tooltip/popover lists each alternative value and source link.

## Builder Review Round 2 Fixes

1. **Zero console errors / React warnings**: Replaced raw `<script>` in `layout.tsx` with `next/script` (`strategy="beforeInteractive"`), cleaned up quiz advance timer on unmount, and verified zero runtime `ReferenceError`s or React hydration warnings across every route.
2. **Mobile `/results` above the fold (390×844)**: Compacted header to title + 1-line subtitle + single-row icon action buttons, merged quick tweaks and audience toggles into one horizontally scrollable chip row, trimmed "Don't buy yet" to a slim 2-line callout, and switched Pick #1's mobile visual/price section to a compact side-by-side header so card #1 (silhouette, brand/model, Fit, price) appears well inside the first viewport.
3. **Mobile `/compare` fixed**: Eliminated sticky header overlap by using `top-0` inside the horizontal scroll container on `< lg` and viewport `lg:top-16` on desktop (`lg:overflow-x-visible`), capped the sticky spec label column to `92–96px` on mobile, moved silhouettes/confidence into a compact first tbody row on mobile so the sticky header only holds wrapped 2-line model name + price + remove button (no cut-off truncation).
4. **Unknown shape silhouette (`RacketVisual.tsx`)**: Replaced `"SHAPE N/A"` text inside the head with a neutral dashed ghost outline, small circular `?` badge, and `"Shape not published"` caption.
5. **Explicit unknown labels on `/rackets/[id]`**: Hero badge row now always labels unknown fields (`"Shape: not published"`, `"Weight: not published"`, `"Touch: not published"`).
6. **Grouped unknown spec chip on `/results`**: Added `UnknownSpecsPopover.tsx` so missing specs collapse into a single muted chip (`"N specs not published"`) with a hover/tap popover listing each unpublished field, letting known specs stand out.
7. **`/rackets` mobile compact 2-col grid & `"Newest first"` default sort**: Added a Grid/List toggle, defaulted mobile to compact 2-column cards (silhouette, brand, model, year, price, up to 3 chips), and changed default sort to `"Newest first"` (year desc, then documented spec count desc, then UK stock).
8. **Home "Live UK snapshot" deck**: Filters strictly to 2026/2027 models with high spec confidence and UK in-stock price, choosing 3 from distinct brands (and distinct shapes where available), rotating deterministically per day.
9. **Clean screenshots**: Set `devIndicators: false` in `next.config.ts`.
10. **Polish & motion**: Added subtle animated SVG court-line hero backdrop (`CourtLinesHero.tsx`), volt hover glow (`.rb-card-glow`), smooth `CountUp` on Home catalogue stats, and spring stagger on `/results` cards — all respecting `prefers-reduced-motion`.
11. **Speed & CLS**: Maintained `display: "swap"` on self-hosted fonts, fixed visual dimensions to prevent layout shift, and lean paginated slim index on `/rackets`.

## Builder Review Round 3 Polish

1. **Showpiece Home Hero (`HeroShowcase.tsx`, `src/app/page.tsx`)**: Upgraded hero display type to fluid `clamp` up to ~86px (`tracking-[-0.04em]`, `leading-[0.95]`), built a large hero racket stage with slow pointer parallax/tilt and soft volt radial glow, and placed the 3 daily-rotated snapshot rackets beneath it as an interactive fanned card stack (`aria-pressed`) that swaps the hero racket on hover/tap. On 390×844 mobile, headline, primary CTA, and the hero racket visual all sit inside the first viewport.
2. **Per-racket colourway & pattern diversity (`RacketVisual.tsx`)**: Hashed each racket's `id` deterministically (FNV-1a) into a 2–3 tone brand-appropriate colourway family, 3 hole-density matrices per shape, and 3 subtle face graphic motifs so every grid looks varied and collectible.
3. **`/rackets` `"Featured"` round-robin sort & mobile card UX (`CatalogueBrowser.tsx`, `CompareButton.tsx`)**: Added `"Featured"` as default sort (year desc → documented spec count desc → round-robin brand interleave so page 1 showcases diverse brands), kept `"Newest first"` as an option, made the whole 2-col card tap to `/rackets/[id]`, and turned Compare into a crisp top-right icon button (`aria-pressed`).
4. **Compact mobile `/results` cards (`ResultsView.tsx`)**: Limited mobile cards to first 2 reasons + 1 trade-off with a `"More reasons & trade-offs"` expand toggle (`aria-expanded`), and added a 5-bar mini feel chart (`PWR/CTL/HND/ARM/SPN`) right beside the price on mobile.
5. **"How sure are we?" confidence explainer (`ConfidencePopover.tsx`)**: Upgraded confidence pills on `/results`, `/rackets/[id]`, and `/compare` into interactive popovers detailing which of the 6 core specs are brand-published, retailer-listed, inferred, or not published, with clickable source links.
6. **"Your target" animated radar overlay (`TargetRadarOverlay.tsx`)**: Added an animated 5-axis SVG radar chart on `/results` comparing `result.target`, the selected pick (`#1–#5` selector with `aria-pressed`), and the liked racket baseline when on the "Like my racket" path.
7. **Live `report.json` stats in Footer & `/about` (`catalogue.ts`, `SiteFooter.tsx`, `about/page.tsx`)**: Read `data/catalogue/report.json` dynamically for last pipeline run date, rackets, brands, source count/listings, and added the excluded-sources note (*"Some UK shops are not included because their terms don't allow automated collection."*).
8. **ASA/CAP clarity on `/disclosure`**: Explicitly stated that no affiliate links are live in this build, prices are a dated snapshot, and future affiliate links will be labelled `"Ad"` upfront under ASA/CAP rules.
9. **1–2 A4 page Print stylesheet (`globals.css`, `ResultsView.tsx`)**: Hid nav/footer/chrome in `@media print`, tightened pick cards for 1–2 A4 portrait pages, and printed the full share URL as plain text at the bottom.
10. **Accessibility**: Verified `aria-pressed` on all toggle chips/buttons, visible focus rings in both themes, AA contrast, and full keyboard operability in the quiz.

## Builder Brief Round 4 — Real Product Photos

1. **Manifest loader (`src/lib/images.ts`, `src/lib/photo.ts`, `src/lib/catalogue.ts`)**: Reads `../data/images/manifest.json` server-side with `mtimeMs` cache invalidation (rebuilding the slim index whenever `manifest.json` updates) and ships only `{ src400, src800, cutout, credit, page }` to the browser. Never modifies `app/public/racket-images/` or `data/images/`.
2. **`<RacketPhoto>` (`src/components/RacketPhoto.tsx`)**: Replaced product silhouettes everywhere a specific racket appears (Home hero & fanned stack, `/results`, `/results/all`, `/rackets` grid & list, `/rackets/[id]` hero & similar rackets, `/compare` header/frame/picker, Compare Dock thumbnails, and `/find/like` search).
   - `cutout: true` WebPs sit on a designed spotlight stage (court-blue + subtle volt radial glow in dark theme; warm paper stage in light theme) with a soft blurred elliptical floor shadow, consistent square framing, and gentle hover lift.
   - `cutout: false` photos render inside an intentional light studio tile (`#f4f3ef`, rounded, padded) in both light and dark themes.
   - Uses responsive `srcSet` (`400w, 800w`) + `sizes`, explicit `width`/`height` (zero CLS), `decoding="async"`, `loading="lazy"` (`eager` + `fetchPriority="high"` on hero, Pick #1, and racket detail hero).
   - Missing photos render a neutral editorial tile (display brand name, small-caps model, `"Photo not available"`) — never a generated racket silhouette. The 4 generic shape diagrams on the Home page remain clearly labelled `"Shape diagram"`.
3. **Credits & `/image-credits` (`src/app/image-credits/page.tsx`, `src/components/ImageCreditsTable.tsx`)**: Added `"Image: <credit>"` captions linking to the source page on `/rackets/[id]` and `/compare`, created `/image-credits` with the verbatim ownership & 48-hour removal notice plus a searchable/paginated attribution table of every manifest entry, and linked it from both `SiteFooter` and `/disclosure`.
4. **Euro brand list prices**: Restricted non-GBP EUR prices strictly to the `/rackets/[id]` price table formatted as `"€X brand list price (EU store, not a UK price)"`; excluded from `/results` cards, `/compare`, `/rackets` cards, sorting, budget, and best-price logic.

## Builder Review Round 5 — Final Polish

1. **Zero horizontal overflow at 390px (`ResultsView.tsx`, `ConfidencePopover.tsx`, `ConflictPopover.tsx`)**: Stacked mobile `/results` pick cards cleanly vertically (full-width photo stage on top → brand/model/Fit/price/CTA full width → full-width 5-bar feel strip below), enforced `min-w-0` / `break-words` across grid children, capped popovers to `max-w-[calc(100vw-2.5rem)]`, and added a dedicated Playwright e2e test asserting `document.documentElement.scrollWidth <= window.innerWidth` at 390×844 across `/results` (first & like), `/rackets`, `/compare`, and `/rackets/[id]`.
2. **Larger 4:5 photo stages with tight padding (`RacketPhoto.tsx`, `src/app/rackets/[id]/page.tsx`, `ResultsView.tsx`)**: Upgraded `/rackets/[id]` hero photo column to ~42% width (`lg:col-span-5`) with a tall `aspect-[4/5]` `detail` stage and reduced padding (`p-2 sm:p-3`) so cutouts fill ~85–90% of stage height; applied the same tall `aspect-[4/5]` tight-padding stage (`p-1.5 sm:p-2`) to `/results` pick tiles and `/rackets` grid cards.
3. **Larger 96px `/compare` thumbnails (`RacketPhoto.tsx`, `CompareView.tsx`)**: Added a dedicated `compare` variant (`h-24 w-20`, 96px tall with `p-1` padding on the cutout stage) for both desktop sticky headers and the mobile frame row.

## Anything Needed From Builder

- Everything in `engine/types.ts`, `engine/feel.ts`, and `engine/engine.ts` integrated cleanly (including the `eva`/`foam` core updates, `audience: "adult"` default, and extended similarity/change weights).
- Built and verified against the full live `data/catalogue/rackets.json` (730 rackets, 28 brands, 599 UK in-stock) — all 743 static/SSG pages generate cleanly with zero warnings.
- Minor note for future rounds: if `engine/engine.ts` adds new exclusion rules, let us know so we keep `isExcludedSlim()` in `app/src/lib/slim.ts` in lockstep (or export a slim-compatible exclusion helper from `engine/`).
- On `/results`, the `step_up` role is styled and ready whenever `engine.ts` starts assigning it.
