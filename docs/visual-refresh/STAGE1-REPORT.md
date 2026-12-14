# STAGE REPORT — Stage 1 passed, preview only

## FOLLOW-UP REPORT — 14 December 2026

Builder relayed [Paul’s five decisions](DECISIONS.md) at 19:06. Stage 1 ends here.
There was no local PLAN.md, so [Decisions override](STAGES.md#decisions-override)
records the changes to the plan. No commit, push or deployment.

### Files changed in this follow-up

- `docs/visual-refresh/DECISIONS.md` (new), `docs/visual-refresh/STAGES.md` and `docs/visual-refresh/STAGE1-REPORT.md`
- `app/next.config.ts`, `app/src/lib/oxdogUpgrade.ts` (new) and `app/src/app/upgrade/page.tsx`
- `tests/redirects.test.ts`, `tests/upgrade.test.ts` and `app/e2e/upgrade.spec.ts`

### Oxdog URL

The guard and picker share the exact ordered slug for
`/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027`.
Next reads `data/catalogue/rackets.json` when it builds its redirects.
Only absence from the full catalogue can trigger the rule. Missing files,
sample data, stock changes and sitemap selection alone cannot trigger it.
The rule specifies `statusCode: 301`. The existing host redirect is unchanged.

| Rackets in the build | First HTTP response | Destination |
| --- | --- | --- |
| Both, as in the committed catalogue | 200 | Comparison page, no Location header |
| 2026 only | 301 | `/rackets/oxdog-ultimate-pro-light-2026` |
| 2027 only | 301 | `/rackets/oxdog-ultimate-pro-light-2027` |
| Neither | 301 | `/upgrade` |

Local production checks used GET requests with redirect following disabled.
With both rackets present the comparison had static HTML, a prerender manifest
entry and no redirect rule. It was indexable in headers and HTML with a
self-canonical URL on `https://racketbrief.xyz`, matching Open Graph URL,
title, breadcrumb, verdict and nine visible rows without JavaScript.
The sitemap listed it once among 169 upgrade pairs and omitted the reverse.
All three links from the picker and racket pages worked.

For each removal scenario I rebuilt an isolated copy of the app inside this
worktree with one or both IDs removed from a copy of the catalogue. Each
first response was a real HTTP 301. Each target
returned a direct 200, the reverse returned 404 and the retired URL disappeared
from the prerender manifest, sitemap and picker.

### Verification

| Command | Result |
| --- | --- |
| `cd app && pnpm build` | Passed, 1,086/1,086 pages |
| `cd app && pnpm typecheck` | Passed, zero errors |
| `pnpm test` | Passed, 124/124 across nine files, up from 119 |
| `cd app && E2E_PORT=3199 npx playwright test` | Passed, 88/88 on desktop and mobile |
| `pnpm exec next start -H 127.0.0.1 -p 3198` in app and `node screenshots-review/stage1/production.cjs` from the root | Passed the production checks above |
| `pnpm build` and `next start` on port 3197 for each removal scenario | Passed 3/3 builds and HTTP checks |
| `pnpm test tests/redirects.test.ts tests/upgrade.test.ts` per fixture | Passed 35/35 in each case |
| `E2E_PORT=3197 npx playwright test e2e/upgrade.spec.ts --config=fixture.playwright.config.ts -g 'Oxdog search landing page'` against the isolated builds | Passed 4/4 per fixture, 12/12 in total |
| `git diff --check` | Passed |

The build rewrote `app/next-env.d.ts`. It matches the pre-build copy byte for
byte after verification. Catalogue and takedown checksums also match.
The temporary Playwright config used the existing browser projects with
`webServer` disabled to test each running production build. I removed the
temporary copy after testing and kept the logs in `screenshots-review/stage1/follow-up/`.

### Scope and deviations

No scope deviations. The tests now check the appropriate response for the
catalogue in use. The host test excludes only the exact Oxdog rule from its
count. Product photos, takedowns, retailer wording and the homepage are
unchanged. The film-first layout and gated mobile autoplay are recorded for
Stages 3 and 4. No new dependencies or paid assets.

**Stage 2 — Retailer disclosures only** has not started. It covers accurate
disclosures, affiliate link labels and the true lowest price alongside any
dearer preferred offer. Takedowns continue through `data/images/takedown.json`.

## Original Stage 1 build

### Files changed or added

- docs/visual-refresh/STAGES.md, STAGE1-REPORT.md
- app/THIRD_PARTY.md
- app/src/app/fonts/bricolage-grotesque-latin.woff2, OFL.txt
- app/src/app/globals.css, layout.tsx, page.tsx, upgrade/page.tsx
- app/src/components/GbTop10.tsx, HeroShowcase.tsx, SiteHeader.tsx, SiteFooter.tsx, ThemeProvider.tsx
- app/e2e/flows.spec.ts, gb-top10.spec.ts, upgrade.spec.ts
- tests/upgrade.test.ts

### Original verification

The original build generated 1,086 pages. Typecheck, all 119 unit tests,
all 88 browser tests and `git diff --check` passed. The build retained all
four finder options, both GB lists, /image-credits and exact affiliate wording.

### Packages

No project packages added. Corepack cached pnpm 10.34.6 and 12.29.0 (MIT). Bundled the existing Bricolage Grotesque font locally (SIL OFL 1.1).

### Original deviations

Brought the shell and GB contrast forward to measure them separately from media changes. Fixed the existing hero’s contrast, reduced-motion hydration and 320 px margins after testing exposed issues.

### Original Lighthouse 12.8.2 results — Performance/Accessibility

- Mobile home went from 91/97 locally to 95/100. The supplied live baseline was 93/97. Desktop home went from 100/97 to 100/100.
- Mobile finder scored 94/100 and Oxdog 97/100. Both scored 100/100 on desktop. All six final runs had CLS 0.000.
- Local mobile home LCP improved from 3.56 s to 2.89 s, still above the 2.5 s aim. Evidence is in screenshots-review/stage1/.

### Original limitations

No Stage 1 blockers. Local Best Practices stayed at 96 because localhost lacked Vercel’s analytics scripts. No commit, push or deployment.
