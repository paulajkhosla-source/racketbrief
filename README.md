# RacketBrief

UK padel racket finder. The site is live at https://racketbrief.xyz, hosted on the Vercel Hobby plan, and auto-deploys from `main`.

| Part | Path | Built by |
|---|---|---|
| Polite fetcher (robots.txt, terms-checked sources, 3 s/request, cached, resumable) | `pipeline/fetch.py`, `pipeline/sources.json` | Builder |
| Product-page enrichment (spec "Label: value" lines only) | `pipeline/enrich.py` | Builder |
| Normaliser/merger (source + URL + date + confidence + conflicts on every field) | `pipeline/extract.py` → `data/catalogue/rackets.json`, `report.json` | Builder |
| Padel balls: detect ball listings in the cached feeds, parse pack sizes, merge specs, attach the Testfakta lab results, and fetch Bullpadel's own ball pages (robots-checked, 3 s, cached) | `pipeline/balls.py`, `data/balls/evidence.json` → `data/catalogue/balls.json`, `balls-report.json` | Builder |
| Ball photos | `pipeline/images.py --balls` → `app/public/ball-images/`, `data/images/balls-manifest.json` | Builder |
| Neon-ready SQL | `db/migrations/001_init.sql`, `db/seed.sql` (generated), `db/build_seed.py`, `db/verify_pg.mjs` | Builder |
| Feel model + engine (deterministic, no LLM) | `engine/*.ts` | Builder |
| Upgrade check ("I have Y, thinking of X"): spec-by-spec diff and plain-English verdict, deterministic | `engine/upgrade.ts`, `app/src/lib/upgradePairs.ts` | Builder |
| Tests: Callan AT10 regression + engine invariants | `tests/*.test.ts` (`pnpm test`) | Builder |
| Next.js app (UI, pages, e2e) | `app/` | Neon (Gemini via T3), reviewed by Builder |

## Refresh / resume the data
```
python3 pipeline/fetch.py            # skips cached pages; --refresh to refetch; --only <source>
python3 pipeline/extract.py          # first pass
python3 pipeline/enrich.py           # fetches product pages only for rackets still missing weight/balance; resumable
python3 pipeline/extract.py          # re-merge with page specs
python3 pipeline/balls.py            # padel balls from the same cached feeds; --refresh refetches the Bullpadel ball pages
python3 pipeline/images.py --balls   # ball photos (only for new balls; honours takedown/overrides)
python3 db/build_seed.py             # seed.sql + data/racketbrief.sqlite
node db/verify_pg.mjs                # loads schema + seed into in-memory Postgres
pnpm test                            # expect >= 74 unit tests
cd app && npx playwright test        # expect >= 52 e2e tests
```
Later, on Neon (after Paul OKs a project): `psql "$DATABASE_URL" -f db/migrations/001_init.sql -f db/seed.sql`.

Sources excluded because their terms prohibit crawling/scraping: Express Padel, PadelHQ, StarVie (see `pipeline/sources.json`). Use them only with permission or an affiliate product feed.

## Search (SEO)

Static, data-driven pages, rebuilt on every deploy from `data/catalogue/rackets.json`:

- `/best` hub, `/best/[slug]` guides (level, budget, shape, feel, 2026/2027 models) and `/brands/[slug]`: built by `app/src/lib/landing.ts`. A page with fewer than 8 eligible UK in-stock rackets is skipped, so none are thin.
- `/compare/[pair]`: up to 50 curated head-to-heads (different brand, same shape and model year, prices within 25%).
- `sitemap.xml` and `robots.txt` (Next metadata routes), canonical URLs, Open Graph, Product / ItemList / BreadcrumbList JSON-LD (only known fields; GBP offers).
- `/balls` (filter + sort), `/balls/[id]`, `/balls/compare?ids=a,b` and `/balls/best/[slug]` (fast, long-lasting, cheapest per ball): built from `data/catalogue/balls.json` by `engine/balls.ts`. Speed and longevity scores use only an independent lab result, then the brand's own rating or words (speed only); otherwise "Not enough data". Template shop speed labels (such as a shop's generic Fast/Medium/Slow) are shown on the ball's page but are not scored. Marketing claims are quoted and never scored. Each lab result shows the test date and that newer versions may differ. Listings with an unclear pack size get no per-ball price. To add or update lab results, edit `data/balls/evidence.json` (cite the source; set `matchId` only when the tested ball is clearly the same model).
- `/upgrade` (picker over all rackets; `?y=<id>` and `?x=<id>` prefill) and `/upgrade/[y]-vs-[x]` (direction matters: Y is the racket you have, X the one you're considering). `engine/upgrade.ts` diffs balance, weight, stiffness (the feel model's touch, only from a stated core hardness or stated feel), sweet spot (from shape alone; hybrids only compare with hybrids), power, control, arm comfort and best UK in-stock price, then writes the verdict and an arm note. A dimension is only compared when both rackets publish the specs it needs; otherwise it reads "Unknown" and the verdict says it is limited (`full` = all six core dimensions known, `limited` = at least two, `minimal` = no verdict). No neutral defaults leak in. Any pair of real rackets renders on demand; only the curated set from `app/src/lib/upgradePairs.ts` (model-year successors, then popular step-ups, at least 4 of 6 core specs known, capped at 300) is pre-built, listed in the sitemap and indexable. Every other pair is `noindex`. Bad slugs, unknown ids and a racket against itself are 404. Entry points: nav, home, and "Thinking of switching from this?" on every racket page.
- Site origin is `https://racketbrief.xyz`; override with `NEXT_PUBLIC_SITE_URL`. The old `https://racketbrief.vercel.app` address still works as a fallback.
- Search Console / Bing verification: set `GOOGLE_SITE_VERIFICATION` (and optionally `BING_SITE_VERIFICATION`) in Vercel and redeploy. The values render as meta tags.

## Hosting note
The site is live at https://racketbrief.xyz on the Vercel Hobby plan, and auto-deploys from `main`. Static data app: no database is needed at runtime. The app reads `data/catalogue/*.json` and `data/images/*.json`. The Vercel root directory is `app/`, with "include source files outside the root directory" enabled.
Photo takedown/swap: edit `data/images/takedown.json` (`rackets`, `balls` or `sources` lists) / `overrides.json` (rackets) / `balls-overrides.json` (balls) and redeploy.
