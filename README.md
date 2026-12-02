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
pnpm test                            # expect >= 45 unit tests
cd app && npx playwright test        # expect >= 36 e2e tests
```
Later, on Neon (after Paul OKs a project): `psql "$DATABASE_URL" -f db/migrations/001_init.sql -f db/seed.sql`.

Sources excluded because their terms prohibit crawling/scraping: Express Padel, PadelHQ, StarVie (see `pipeline/sources.json`). Use them only with permission or an affiliate product feed.

## Search (SEO)

Static, data-driven pages, rebuilt on every deploy from `data/catalogue/rackets.json`:

- `/best` hub, `/best/[slug]` guides (level, budget, shape, feel, 2026/2027 models) and `/brands/[slug]`: built by `app/src/lib/landing.ts`. A page with fewer than 8 eligible UK in-stock rackets is skipped, so none are thin.
- `/compare/[pair]`: up to 50 curated head-to-heads (different brand, same shape and model year, prices within 25%).
- `sitemap.xml` and `robots.txt` (Next metadata routes), canonical URLs, Open Graph, Product / ItemList / BreadcrumbList JSON-LD (only known fields; GBP offers).
- `/balls` (filter + sort), `/balls/[id]`, `/balls/compare?ids=a,b` and `/balls/best/[slug]` (fast, long-lasting, cheapest per ball): built from `data/catalogue/balls.json` by `engine/balls.ts`. Speed and longevity scores use only an independent lab result, then the brand's own rating or words (speed only); otherwise "Not enough data". Template shop speed labels (such as a shop's generic Fast/Medium/Slow) are shown on the ball's page but are not scored. Marketing claims are quoted and never scored. Each lab result shows the test date and that newer versions may differ. Listings with an unclear pack size get no per-ball price. To add or update lab results, edit `data/balls/evidence.json` (cite the source; set `matchId` only when the tested ball is clearly the same model).
- Site origin is `https://racketbrief.xyz`; override with `NEXT_PUBLIC_SITE_URL`. The old `https://racketbrief.vercel.app` address still works as a fallback.
- Search Console / Bing verification: set `GOOGLE_SITE_VERIFICATION` (and optionally `BING_SITE_VERIFICATION`) in Vercel and redeploy. The values render as meta tags.

## Hosting note
The site is live at https://racketbrief.xyz on the Vercel Hobby plan, and auto-deploys from `main`. Static data app: no database is needed at runtime. The app reads `data/catalogue/*.json` and `data/images/*.json`. The Vercel root directory is `app/`, with "include source files outside the root directory" enabled.
Photo takedown/swap: edit `data/images/takedown.json` (`rackets`, `balls` or `sources` lists) / `overrides.json` (rackets) / `balls-overrides.json` (balls) and redeploy.
