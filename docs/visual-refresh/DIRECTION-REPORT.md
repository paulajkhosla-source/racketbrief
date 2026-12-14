# RacketBrief direction checkpoint

14 December 2026 · `video-refresh` at `261abec` · Local preview only. All changes are uncommitted.

## 1. Direction

The film, original finder illustrations and existing product photos carry the first screen. Court lines, bold type and lime actions connect the pages. Keep prices, unknowns and disagreements clear. Expand the evidence when needed. See [DIRECTION.md](DIRECTION.md) for the wider plan.

## 2. Three working templates

- **Home** — Film first, then all four finder options. Daily picks and the GB top 10 show selectable rackets, with photos for catalogue matches. The shape guide pairs silhouettes with control and power bars. Phone autoplay respects reduced motion.
- **NOX AT10 Genius 18K Alum 2026** — A zoomable photo leads into four published specs, stock and comparison. Estimated feel bars require supporting data. Source conflicts stay visible. Detailed evidence opens in place.
- **Adidas** — Chosen for its previous 133-word first screen. Three rackets, the adult count and dated UK price range introduce a sortable top 15. Prices and original ranks remain visible. The full catalogue link also includes juniors.

Shared detail and brand templates apply these changes across the catalogue. Photography, takedowns, affiliate defaults and honesty wording are unchanged. No retailer data was collected.

## 3. Files changed or added at this checkpoint

- `app/src/app/` — `page.tsx`, `globals.css`, `layout.tsx` (wordmark font preload), `rackets/[id]/{page.tsx,ProductStage.tsx,RacketProfile.tsx,detail.module.css}`, `brands/[slug]/{page.tsx,RankedGrid.tsx,brand.module.css}`.
- `app/src/components/` — TSX for FilmHero, HomeEntryCards, HeroShowcase, GbTop10, ShapeStory, SiteHeader, SiteFooter, FooterLayout, RacketPhoto, SimilarRacketPhoto, ConfidencePanel, ConfidencePopover and ConflictPopover. CSS modules for FilmHero, GbTop10 and FooterLayout. Added `useNearby.ts`.
- `app/e2e/{brand,racket-detail}.spec.ts`, `docs/visual-refresh/{DIRECTION,DIRECTION-REPORT}.md`.
- `screenshots-review/direction/` — 12 production PNGs, first screen and full page at 390 × 844 and 1440 × 900, plus `after-words.json` and `lighthouse.json`. This directory is ignored by Git.

Earlier Stage 4 work remains in place, including the slim catalogue, keyboard controls, shape sequence, playback safeguards and axe checks. I enabled the shared wordmark font preload because the NOX and Adidas trials exceeded 2.5 s. The detail page now loads the confidence panel on demand.

## 4. Verification

- App `pnpm build` generated 1,086 pages. App `pnpm typecheck` passed.
- Root `pnpm test` passed 141/141 in 10 files.
- App `E2E_PORT=3199 npx playwright test` — 156/156 passed, 0 failed.
- `git diff --check` — passed. The normal checkout could not lock the read-only Git index. I ran `git checkout app/next-env.d.ts` with a temporary index built from HEAD inside the worktree. The file matches HEAD byte for byte and has no diff.
- Local `pnpm exec next start -H 127.0.0.1 -p 3195` served `/image-credits` and `/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027` with HTTP 200. The upgrade page is indexable and self-canonical, with nine rows.

Initial runs caught a daily pick link whose accessible name omitted part of its caption and GB tabs receiving focus before keyboard controls were ready. Fixed both in the app. One later run received SIGTERM after 70 tests. I stopped another when a new test matched five disclosures, targeted the scoring section by name and added a check on the nested explanation. Reran the whole suite. No assertion was removed or weakened. Additional axe checks passed in light and dark themes. Reduced motion was checked at nine widths from 320 to 1,440 px.

## 5. Visible words at 390 × 844

| Page | First screen | Whole page |
| --- | ---: | ---: |
| Home | 52 → 24 | 481 → 299 |
| NOX | 34 → 34 | 484 → 304 |
| Adidas | 133 → 43 | 988 → 275 |

Same text-node and viewport method as the supplied baseline, before scrolling or opening disclosures. The home GB section went from 99 to 68 words. NOX keeps the same first-screen count while showing the specifications, availability and actions together.

## 6. Mobile Lighthouse

Blender was absent before every Lighthouse run. Three cold mobile runs per page on local production with Lighthouse 12.8.2. Scores and LCP use medians, following Stage 3.

| Page | Performance | Accessibility | LCP | CLS | All LCP runs (ms) |
| --- | ---: | ---: | ---: | ---: | --- |
| Home | 98 | 100 | 2.343 s | 0 | 2,421 / 2,304 / 2,343 |
| NOX | 97 | 100 | 2.492 s | 0 | 2,474 / 2,492 / 2,561 |
| Adidas | 98 | 100 | 2.317 s | 0 | 2,327 / 2,317 / 2,316 |

All three medians met the targets. One NOX run exceeded the LCP limit by 61 ms. The home poster was the LCP element in all three runs. These are local lab results.

## 7. Packages

None installed. Reused the existing Lighthouse tools and the earlier Stage 4 axe-core 4.14.1 dependency and licence notice. No paid assets.

## 8. Question for Paul

Are “Ready to upgrade” and “Upgrade check” distinct enough at a glance?

## 9. Next

Stop for Paul's review. If approved, apply the direction to finder and results, compare and guides, then repeat the mobile checks. No other templates were redesigned. Nothing was committed, pushed or deployed.
