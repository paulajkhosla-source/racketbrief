# RacketBrief video refresh · perf1 · 15 December 2026

**All ten local templates passed.** Median performance was 98–99. Across all 30 final runs, performance was 97–99, accessibility 100, LCP under 2.5 s and CLS 0. Home improved by 150 ms, the quiz by 149 ms and Compare by 74 ms. Upgrade was 103 ms slower. No median performance score fell.

**The six preview failures remain unverified after the changes.** The smallest local margin was 93 ms on NOX, while the six original preview gaps ranged from 217 to 891 ms. The likely cause is slower remote delivery amplified by Lighthouse’s handling of the preview’s extra origin. I left everything uncommitted on `video-refresh` at `f04f4b6`. No push, deployment or Vercel setting change.

## Mobile Lighthouse

All LCP values are milliseconds, rounded after taking each median of three. The last column lists individual local runs. Baselines come from the supplied reports in `/workspace/t3-reviews/lh-owed/`, preview `rb/` at 11:41–11:47 UK and local `rb-local/` at 11:51–11:56 UK.

The final run used `next start` on port 3286 and a fresh Chrome 157 process per navigation with `CHROME_PATH=/usr/bin/google-chrome` and `--chrome-flags="--headless=new --no-sandbox"`. Both sets used Lighthouse 12.8.2, mobile 412 × 823, DPR 1.75, 150 ms RTT, 1,638.4 kbit/s and 4× CPU slowdown. I checked for Lighthouse, headless Chrome and Blender before every run, waited whenever busy and repeated attempts if another Chrome profile appeared mid-run.

| Template | Preview LCP before | Local LCP before | Local LCP after | Local performance | Local LCP runs after |
|---|---:|---:|---:|---:|---:|
| Home | 3144 | 2407 | 2257 | 98 → 99 | 2267 / 2257 / 2255 |
| Finder results | 2303 | 2404 | 2404 | 98 → 98 | 2409 / 2404 / 2404 |
| NOX AT10 | 2790 | 2404 | 2407 | 98 → 98 | 2410 / 2407 / 2405 |
| Compare | 2696 | 2479 | 2405 | 98 → 98 | 2405 / 2404 / 2407 |
| Adidas brand | 2112 | 2404 | 2404 | 98 → 98 | 2412 / 2404 / 2404 |
| Beginners’ guide | 2872 | 2404 | 2404 | 98 → 98 | 2302 / 2404 / 2406 |
| First racket quiz | 3145 | 2254 | 2105 | 99 → 99 | 2105 / 2105 / 2106 |
| Racket catalogue | 2976 | 2302 | 2296 | 98 → 98 | 2296 / 2149 / 2405 |
| Upgrade | 1866 | 2151 | 2254 | 99 → 99 | 2258 / 2254 / 2253 |
| Balls | 1928 | 2404 | 2405 | 98 → 98 | 2407 / 2404 / 2405 |

Accessibility was 100 and CLS was 0 throughout the baseline and final runs. Upgrade’s 2,254 ms median is within its previous 2,103–2,255 ms range. Its simulated first paint stayed near 1,055 ms. The changes of 1–3 ms elsewhere are too small to interpret.

- The home poster was the first subresource requested in all three final home runs. Quiz HTML transfer fell from 19,523 to 13,571 bytes and catalogue from 43,052 to 36,827. Compare’s decoded HTML fell from 137,565 to 119,287 bytes.
- Local 404 responses fell from 60 to zero. Automatic home prefetches fell from 30/30 navigations to 3/30. The quiz still prefetched home after paint, now including the poster. Its full transfer rose from 225.8 to 231.4 kB despite the smaller document. The local build omits Vercel telemetry, so these savings cannot be assumed on preview.

The results URL used `/results?path=first&budgetMax=150&arm=sometimes&weightPref=light&frequency=weekly`. NOX was `/rackets/nox-at10-genius-18k-alum-2026`. Compare was `/compare/adidas-arrow-hit-control-2026-vs-siux-electra-pro-shadow-2026`. All ten paths and query strings match the original runs.

## Why the preview failed

**There is a real delivery delay, and Lighthouse magnifies the variability.** Across the supplied 30 runs per environment, median observed time to first byte was 333 ms on preview and 11 ms locally. Median observed LCP was 862 ms and 156 ms respectively. Across the 24 image runs per environment, median observed image load delay was 183 vs 29 ms and load duration was 272 vs 7 ms. These are Chrome trace times before mobile simulation.

**The strongest predictor of the scored failures was the network model.** All 17 preview runs with an estimated alias round-trip time (RTT) of 181–316 ms failed LCP. All 13 with estimates of 0.082–0.166 ms passed. Observed TTFB medians for these groups were similar at 323 and 343 ms. On the beginners’ guide, Chrome painted at 809 / 677 / 798 ms while Lighthouse scored 3,324 / 1,154 / 2,872 ms.

Lighthouse 12.8.2 adds each origin’s excess RTT over the lowest estimate to the 150 ms mobile baseline. The only other preview origin was `vercel.live`, estimated at 0.090–0.158 ms. The guide’s three simulated alias round trips therefore cost about 423 / 150 / 360 ms each. Local had one origin. I checked `network-rtt` against the installed Lantern code in `NetworkAnalyzer.js`, `Simulator.js` and `ConnectionPool.js`. These estimates are sensitive to connection timing. The reports cannot establish why the estimates split into two groups.

The toolbar request to `/_next-live/feedback/feedback.js` returned an empty 204 after observed LCP in all 30 runs. Its extra origin can affect the simulation even though the script did no work. The preview bundle identifies `/44987d1198575cbe/script.js` as Analytics and `/46e695c3817a8aef/script.js` as Speed Insights. Both returned 200 at low priority. At least one finished before observed LCP in only 4/30 runs. The two local `/_vercel/` equivalents returned 404. Home page prefetches began before observed LCP in 9/30 preview runs and 0/30 local runs.

### What actually painted

- **NOX.** The quoted breakdown matches run 1. For TTFB, load delay, load time and render delay, `largest-contentful-paint-element` reports 600 / 382 / 1,734 / 80 ms on preview and 452 / 0 / 21 / 1,931 locally. The observed `lcp-breakdown-insight` gives 287 / 55 / 606 / 28 and 13 / 9 / 8 / 125 ms. Preview run 2 was the median, with simulated phases of 600 / 1,049 / 1,080 / 61 ms. The preview image really finished late. The local render phase includes simulated contention. Replaying a fresh baseline NOX trace put the 72.4 kB React bundle at the end of Lantern’s LCP calculation, after image completion.
- **Images and video.** All 48 supplied image LCPs passed initial discovery, eager loading and high priority. Static files bypass the Next optimizer. At 412 px and 1.75× DPR, Chrome selected 400 px WebPs, including the 27,954-byte NOX. Detail uses a 28rem breakpoint, compare and catalogue declare 96px and the guide uses 44vw. Home selected one 11,891-byte portrait AVIF with WebP fallback. The 372,114-byte WebM started after observed LCP in all six home runs.
- **Text and CSS.** Both quiz and upgrade headings are in the server response. Observed FCP equalled LCP on all 12 heading runs. No fonts loaded in the 60 supplied runs. Phones use system fonts below 48rem. The wider layout’s local Latin WOFF2 faces use 800 optional and 700 swap with preload disabled. There is no evidence of a font wait or client swap gating either heading. Two blocking stylesheets transferred about 15–20 kB. I rejected inlining after a NOX trial grew HTML transfer from 21.7 to 64.6 kB with essentially unchanged LCP.
- **Caching and transport.** Read-only curl checks found CDN hits with `public, max-age=0, must-revalidate` for home, NOX, compare, brand, guide, balls, the poster and the NOX WebP. Results, quiz, catalogue and upgrade were private, no-store misses with `iad1` in the request IDs. Preview used HTTP/2 and `/_next/static/immutable/`. Sampled CSS had a one-year immutable lifetime. Local used HTTP/1.1 and `/_next/static/`, with `max-age=0` on the photo. Median NOX HTML transfer was smaller on preview, 20,480 vs 21,670 bytes. Longer browser caching cannot remove cold connection costs.

## Changes by file

| File | Change |
|---|---|
| `app/next.config.ts` | Grouped more shared modules in Turbopack. The first preloaded script shrank from 10,133 to 4,447 bytes. Most bytes moved to a later chunk, so initial JS barely changed. |
| `app/src/app/layout.tsx` | Mount Analytics and Speed Insights on Vercel or when its client configuration is supplied. Standalone localhost skips the missing endpoints. |
| `app/src/components/FilmHero.tsx` | Added high-priority AVIF preloads with mutually exclusive media queries. The picture keeps its WebP fallback. |
| `app/src/components/RacketPhoto.tsx` | Kept the 400 px phone preload and added a mutually exclusive wider preload matching `srcset` and `sizes`. |
| `app/src/app/rackets/[id]/ProductStage.tsx` | Removed the separate phone hint now handled by the shared photo. |
| `app/src/components/ResultsView.tsx` | Uses the same preload for the first pick. Alternatives still load lazily. |
| `app/src/components/SiteHeader.tsx` | Disabled automatic logo prefetch of home. |
| `app/src/components/Breadcrumbs.tsx` | Disabled speculative ancestor fetches. A first click may now fetch the destination on demand. |
| `app/src/components/ComparisonCells.tsx` | Reused disclosure icons so React can reference the same SVGs across cells. |
| `app/src/app/find/[path]/page.tsx` | Passes the profile to the server-side quiz projection. |
| `app/src/lib/slim.ts` | Count-only quizzes carry only exclusion inputs and any preselected ID. Catalogue rows abbreviate exact manifest WebP pairs. Missing, single-size and custom sources pass through. |
| `app/src/components/CatalogueBrowser.tsx` | Restores the exact photo URLs for displayed cards and the comparison tray. |
| `tests/slim.test.ts` | Checks engine parity, preselection and lossless photo round trips. |
| `app/e2e/motion.spec.ts` | Checks that one high-priority AVIF hint matches the viewport. |
| `app/e2e/racket-detail.spec.ts` | Checks that only the expected NOX size downloads before enlargement. |
| `docs/visual-refresh/PERF1-REPORT.md` | Saved this report. |

## Verification

- In `app/`, `pnpm build` generated 1,086 pages. `pnpm typecheck` and `pnpm lint` passed. Root `pnpm test` passed 151/151 across 12 files. In `app/`, `E2E_PORT=3199 npx playwright test` passed 162/162. `git diff --check` passed. `app/next-env.d.ts` matches HEAD after restoring the generated file from Git.
- Direct production requests returned 200 for all ten templates, `/image-credits` and `/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027`. The last URL is self-canonical on `https://racketbrief.xyz`. The four finder options, “Ready to upgrade”, “Upgrade check”, trimmed racket copy and design remain. Unknown specs remain blank. Photo files and `data/images/takedown.json` are unchanged. Affiliates remain off. No excluded retailer scraping or `gb-youtube` was added.
- The local evidence is under `screenshots-review/perf1/` (Git-ignored). `final/0-1.json` through `final/9-3.json` follow table order, numbered from zero. `final.log` records the checks before each audit. Diagnostic trials and overlapping attempts are excluded.

## Preview follow-up

1. Re-test the same build on equivalent previews with the Vercel Toolbar enabled and disabled. Keep Chrome, runner location and cache state fixed. Save traces and DevTools logs so observed LCP, simulated LCP, connection reuse and per-origin RTT can be compared. Disabling the extra origin is a hypothesis to test.
2. If the RTT split persists, inspect the runner’s proxy, DNS and TLS path and repeat from a second UK runner. Use the trace timings to separate actual delivery delays from simulation effects.
3. For the four dynamic routes, compare UK first-byte times with function execution closer to UK users. Preserve query-specific responses and photo revalidation for takedowns. No preview settings were changed.
