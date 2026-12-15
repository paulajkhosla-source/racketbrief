# RacketBrief · Stage 5 preview

**Local only** on `video-refresh` at `b5b49f8`. No commit, push or deployment. [Review the 29 templates](../../screenshots-review/stage5/index.html) or [open the screenshot folder](../../screenshots-review/stage5/).

The racket page now shows 28 words on the first screen, down from 34. Its mobile LCP fell from 2.492 s to 2.323 s. All three NOX runs measured **2,316 / 2,409 / 2,323 ms**. All 29 medians met the targets.

## Templates, visible words and Lighthouse

Words are before → after at 390 × 844. The whole page counts initially visible text down the page with disclosures closed. The supplied `measure.mjs` measured the first six routes. Its counting method was also used for the other routes against the Stage 4 production build and this preview. The home GB section stayed at 68 words. The Oxdog first screen retains the full verdict and missing-spec caveat. The racket page has one extra word overall.

Mobile Lighthouse 12.8.2 on production Next.js, default simulated throttling, three fresh Chrome sessions per route. Checked `pgrep -x blender` before every run. All checks were clear. The 404 alone used `--ignore-status-code` so Lighthouse could score its real error page. The table reports medians. The three NOX audits ran sequentially. The other routes ran in staggered batches. P is performance, A is accessibility and LCP is in seconds.

| Template | Change | First screen | Whole page | P | A | LCP | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | Kept film, four options, GB controls and shape story. | 24 → 24 | 299 → 298 | 97 | 100 | 2.467 | 0 |
| Shortlist | Lead photo, fit, trade-off, target bars and radar. | 59 → 47 | 781 → 324 | 97 | 100 | 2.320 | 0 |
| NOX detail | Photo preload, spec icons and one responsive price table. | 34 → 28 | 304 → 305 | 98 | 100 | 2.323 | 0 |
| Head-to-head | Paired rackets, prices and differences by row. | 88 → 66 | 435 → 233 | 98 | 100 | 2.320 | 0 |
| Adidas | Shared sortable cards with original ranks and sources. | 43 → 43 | 275 → 275 | 98 | 100 | 2.339 | 0 |
| Beginners’ guide | Illustrated header, top 15, expandable evidence. | 150 → 49 | 832 → 271 | 97 | 100 | 2.307 | 0 |
| First racket | Illustrated budgets, live matches and keyboard steps. | 79 → 28 | 212 → 111 | 98 | 100 | 2.180 | 0 |
| Ready to upgrade | Court diagrams, one question at a time. | 73 → 33 | 206 → 116 | 98 | 100 | 2.163 | 0 |
| Like my racket | Searchable photo choices and change controls. | 67 → 44 | 267 → 188 | 99 | 100 | 2.174 | 0 |
| All results | Search across ranks, 30 cards per page. | 74 → 54 | 908 → 539 | 97 | 100 | 2.389 | 0 |
| Racket catalogue | Shareable filters, stock, prices and feel bars. | 64 → 44 | 442 → 398 | 97 | 100 | 2.366 | 0 |
| Custom comparison | Sticky row labels, keyboard scrolling and sources. | 120 → 74 | 508 → 341 | 98 | 100 | 2.439 | 0 |
| Comparison picker | Photo grid and search for up to four rackets. | 69 → 38 | 274 → 179 | 98 | 100 | 2.351 | 0 |
| Upgrade check | Two searches and illustrated popular pairs. | 93 → 39 | 479 → 250 | 99 | 100 | 2.183 | 0 |
| Oxdog upgrade | Both photos, full verdict, limitations and nine rows. | 84 → 89 | 507 → 278 | 98 | 100 | 2.226 | 0 |
| Brands | Model photos, adult stock counts and prices. | 82 → 42 | 296 → 198 | 99 | 100 | 2.035 | 0 |
| Guides | Illustrated categories, prices and comparison links. | 100 → 47 | 870 → 326 | 98 | 100 | 2.166 | 0 |
| Ball catalogue | Can photos, filters, per-ball prices and score bars. | 134 → 40 | 1083 → 850 | 98 | 100 | 2.335 | 0 |
| Ball detail | Large photo, pack costs and lab evidence. | 76 → 63 | 856 → 513 | 98 | 100 | 2.222 | 0 |
| Ball guide | Ranked cards with speed and longevity. | 119 → 67 | 458 → 279 | 99 | 100 | 2.261 | 0 |
| Ball comparison | Side-by-side packs, scores, offers and sources. | 55 → 41 | 282 → 223 | 98 | 100 | 2.405 | 0 |
| How we rank | Shape outlines, starting scores and expandable rules. | 156 → 43 | 1028 → 176 | 98 | 100 | 2.166 | 0 |
| About | Dated catalogue figures and editorial principles. | 94 → 69 | 463 → 181 | 99 | 100 | 2.002 | 0 |
| Contact | Direct email, correction and removal cards. | 66 → 53 | 296 → 136 | 99 | 100 | 2.039 | 0 |
| Disclosure | Honesty wording, price policy and ball sources. | 145 → 108 | 671 → 254 | 99 | 100 | 2.023 | 0 |
| Affiliate disclosure | Commission and retailer order up front. | 177 → 60 | 310 → 143 | 99 | 100 | 1.874 | 0 |
| Privacy | Controller, cookies, lawful basis and detailed rights. | 106 → 90 | 870 → 200 | 99 | 100 | 2.107 | 0 |
| Image credits | Thumbnail search, dates, sources and ball links. | 106 → 82 | 1343 → 1130 | 98 | 100 | 2.181 | 0 |
| 404 | Court illustration with home and catalogue links. | 57 → 47 | 168 → 98 | 99 | 100 | 2.011 | 0 |

**85 of 87 cold runs met every target.** One populated comparison took 2.556 s and one empty picker took 2.557 s. All 87 scored 100 for accessibility and recorded zero CLS. See the [per-run results](../../screenshots-review/stage5/lighthouse.json).

## Verification and changes to tests

- In `app`, `pnpm build` generated 1,086 pages. `pnpm typecheck` and `pnpm lint` passed with zero errors or warnings. Root `pnpm test` passed 149/149 in 12 files. Eight new cases cover missing evidence, weight bounds and quiz answers.
- In `app`, `E2E_PORT=3199 npx playwright test` passed 162/162. Six new executions cover quiz keyboard and double-click behaviour, four-column comparison and credit search, pagination and ball links. The first run passed 158/162. I fixed duplicate privacy wording, Oxdog breadcrumb placement and the 404 heading in the pages.
- Brand and guide price selectors now use `best-price`. The catalogue uses `catalogue-brand` and checks all four initial cards. Price, order and brand diversity assertions remain. One responsive retailer table replaced separate layouts, so the old hidden-table check now verifies a single table with every shop link visible, stacked prices and no overflow. The fixture callback was renamed to avoid a false React Hooks warning.
- `pnpm exec next start -H 127.0.0.1 -p 3195` served `/image-credits` and `/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027` directly with HTTP 200. The latter is indexable and self-canonical at `https://racketbrief.xyz/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027`. All nine rows are present without JavaScript. A missing page correctly returned 404 with noindex.
- Axe, overflow and reduced-motion checks passed on 87 page/viewport combinations (390 light, 320 and 1440 dark). The first shortlist card starts at 142 px on mobile. I reproduced a 6.6 px movement as the comparison summary loaded, reserved its height and repeated the comparison audits. `git diff --check` passed. Restored the generated `app/next-env.d.ts` with Git and verified it against HEAD.

## Files changed or added

[Complete path list](../../screenshots-review/stage5/files.txt) for the local preview.

- Under `app/src/app`, the route files for every table entry except home. Also `layout.tsx`, `globals.css`, `best/guides.module.css`, `brands/[slug]/RankedGrid.tsx` and `rackets/[id]/{ProductStage.tsx,RacketProfile.tsx,detail.module.css}`.
- Under `app/src/components`, TSX for CatalogueBrowser, CompareDock, ComparePicker, CompareProvider, CompareView, ComparisonCells, ConfidencePanel, FilmHero, FinderAudience, FooterLayout, GbTop10, GuideBand, GuideIllustration, HomeEntryCards, ImageCreditsTable, Information, LandingRacketRow, LandingView, PairStage, QuizArt, QuizFlow, RacketPhoto, RankedListView, ResultsView, RetailerLink, SimilarRacketPhoto, SiteHeader, TargetRadarOverlay, ThemeProvider and UpgradePicker. Also `useHydrated.ts`, `useNearby.ts`, `balls/{BallBrowser,BallCard,BallPhoto,BallPriceLinks,ScoreChip}.tsx` and CSS modules for CatalogueBrowser, Comparison, GuideBand, ImageCreditsTable, Information, QuizFlow, RankedListView, ResultsView and balls.
- `app/src/lib/{compareFacts,format,resultEvidence,supportedAxes}.ts`, `app/e2e/{brand,flows,seo,stage5}.spec.ts`, `app/e2e/fixtures/affiliate.ts`, `tests/{resultEvidence,supportedAxes}.test.ts`.
- `app/{package.json,pnpm-lock.yaml,eslint.config.mjs,next.config.ts,THIRD_PARTY.md}` and `docs/visual-refresh/STAGE5-REPORT.md`.
- Ignored evidence in `screenshots-review/stage5/` includes the local review index and 116 after PNGs (first screen and full page at 390 × 844 and 1440 × 900), before captures, route and word JSON, supplied-script output in `t3/`, HTTP and axe results, Lighthouse summary and raw reports.

## Packages and decisions

- Added ESLint 10.17.0 and eslint-config-next 16.5.0 as development dependencies with notices. Replaced the obsolete `next lint` script with ESLint and zero warning tolerance. Excluded generated Playwright reports and disposable fixture copies after one concurrent lint attempt encountered a deleted build file. No paid assets or new runtime packages.
- The installer flagged ESLint peer ranges for the import, JSX accessibility and React plugins. They declare support through ESLint 9, which pnpm flagged as deprecated. I kept ESLint 10 after verifying the full lint run.
- Phones use the device’s bold type below 48rem. Wider screens keep Bricolage. Next’s experimental Turbopack settings reduced the initial NOX script requests from eight to six. The first product image loads early, and secondary thumbnails load near the viewport. Recheck these local timings after Next upgrades.
- The four finder options, “Ready to upgrade”, “Upgrade check”, GB top 10, shape story and playback safeguards remain. The engine, photos, takedown data, default-off affiliate flag and required honesty wording are unchanged. No scraping. Unknowns have no inferred values, bars or comparison claims. The explanation filter recognises current engine wording and should be retested if that wording changes.
- These are local lab measurements. No live-site or field measurements were taken.

## Open questions

None for this preview.
