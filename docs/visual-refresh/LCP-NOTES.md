# Mobile home LCP — 14 December 2026

## Measurement

Local production builds on video-refresh, first at aeaa847 and then with the
uncommitted Stage 2 changes. Three cold navigations each, one Chrome process
per run. Both used the 7 December catalogue and the same daily selection.
Builder measured about 3.0 s on Stage 1. The target is 2.5 s.

Lighthouse 12.8.2, Chrome 157.0.8103.78, simulated mobile at 412 × 823,
DPR 1.75, 150 ms RTT, 1,638.4 kbit/s and 4× CPU slowdown. The dev server
was stopped. From the app, run `pnpm build` and
`pnpm exec next start -H 127.0.0.1 -p 3198`. From the worktree root, repeat
the following with a fresh output name per run.

```sh
export CHROME_PATH=/usr/bin/google-chrome
LH=/workspace/racketbrief-video-refresh-notes/lh-tools/node_modules/.bin/lighthouse
"$LH" http://127.0.0.1:3198/ --quiet --save-assets \
  --chrome-flags="--headless=new --no-sandbox" --output=json --output=html \
  --output-path="$PWD/screenshots-review/stage2/after/home-mobile-1"
```

Raw reports, traces, network logs and diagnostic scripts are local to
`screenshots-review/stage2/` and ignored by Git. The numbers are lab
measurements. Localhost returns 404 for the two Vercel analytics scripts,
so the live waterfall may differ.

## Mobile home results

| Metric | Stage 1 baseline | Stage 2 | Change in median |
| --- | --- | --- | --- |
| Performance, three runs | 89 / 94 / 95 | 94 / 93 / 91 | 94 → 93 |
| LCP, ms | 2,930 / 3,007 / 3,008 | 3,025 / 2,965 / 2,904 | 3,007 → 2,965 (−42) |
| TBT, ms | 294 / 94 / 62 | 54 / 153 / 225 | 94 → 153 (+59) |
| Accessibility / CLS | 100 / 0.000 | 100 / 0.000 | unchanged |
| Initial JS, transferred / decoded bytes | 204,696 / 646,603 | 204,696 / 646,603 | 0 |
| Completed by observed LCP, bytes | 354,341 | 354,342 | +1 |
| Full load JS, transferred bytes | 222,918 | 222,918 | 0 |
| Full load, bytes | 456,360 | 456,504 | +144 |

The transfer counts are identical across runs within each build. For the
first 15 requests I counted transfers complete by the trace's observed
LCP, separately from the simulated LCP score. All nine initial JS chunks,
CSS (14,185 bytes), font (41,208) and three images (65,558) kept the same
URLs and sizes. The compressed document grew from 28,694 to 28,695 bytes
with the same decoded size. The full 27 requests include later prefetches.
The racket detail prefetch grew by 145 bytes, with small offsets elsewhere.
The initial JS exceeds the Stage 4 budget by 24.7 kB and overall transfer
through LCP by 4.3 kB, using decimal kB.

Median LCP is still 465 ms over target. Median TBT is under 200 ms but
one run on each build exceeded it. The longest tasks include the same
framework chunk on both builds. With overlapping ranges and unchanged
initial assets, these runs do not establish a speed gain or a regression.

## What paints

The LCP element is the HEAD Gravity Evo (2027) racket photo, the first
daily pick on these builds. The 178 × 210 px image is inside the link
to that racket. The daily seed means tomorrow's file may differ.

1. `app/src/app/page.tsx` lines 124–125 and 180 select the daily picks on
   the server and render HeroShowcase. Its first frame is server-rendered
   with animation initially disabled. HeroShowcase passes priority to
   RacketPhoto, which sets eager loading and high fetch priority.
2. The initial head preloads Bricolage Grotesque and then the responsive
   image, ahead of the stylesheet and async scripts. At 220 CSS px × 1.75,
   Chrome chooses `/racket-images/head-gravity-evo-2027-400.webp` from the
   400w/800w set. It requests that file once. The image costs 23,296 bytes
   including headers. The high-priority preload already works.
3. In baseline run 2 the observed first byte arrived at 8 ms. Chrome
   discovered the image at 61 ms and finished it at 68 ms. CSS finished
   at 70 ms, the font at 66 ms and nine initial scripts by 79 ms.
   The trace shows 14 ms recalculating styles and 53 ms laying out the
   document. Two lazy thumbnails in the same deck added 42,262 bytes
   before the first paint. FCP and LCP coincided at 188 ms on localhost.
4. Lighthouse's scaled phase breakdown for that 3,007 ms run was 452 ms
   to first byte, 531 ms waiting to load, 103 ms transferring the image
   and 1,920 ms waiting to paint, subject to rounding. The last number
   includes simulated network and main-thread contention. It cannot be
   interpreted as a 1.92 s hydration task. The image is visible without
   JavaScript. The 14,185-byte stylesheet blocks rendering, but Lighthouse
   estimates 0 ms of LCP savings from removing that block. The 41,208-byte
   local font uses swap, competes for bandwidth and does not gate the image.

## Stage 3 priorities

These are recommendations only. I replayed the three saved baseline
traces with Lighthouse's Lantern simulator, changing only transfer sizes
in memory. The original estimates reproduced within 1 ms. The request
graph and CPU work stayed fixed, so each saving is indicative and the
figures overlap.

1. **Reduce initial JavaScript.** The Motion chunk transfers 43,111 bytes,
   with about 24 kB unused on the initial view. Keep FilmHero static, make
   the counts immediate, and defer the daily showcase effects and tray
   animation. Check the Motion imports in HeroShowcase, CountUp,
   ThemeProvider and CompareProvider together. One eager import can keep
   the whole chunk on the critical path. Preserve reduced motion, keyboard
   controls and tray restoration. A 12 kB remainder saved 225 ms in replay.
   A 4 kB remainder saved 225–300 ms.
2. **Reserve the first viewport for one poster.** Use a server-rendered
   picture with matched media queries, an eager high-priority image and
   a reserved aspect ratio. Avoid fetching a second crop or fallback.
   Keep the relocated daily shots out of the initial request window and
   verify this in the network log. Native lazy loading still fetched both
   neighbouring images here. Replacing the three early image transfers
   with one 25 kB portrait AVIF plus headers saved 79–150 ms in replay.
   The poster itself is slightly larger than today's first WebP.
3. **Test a smaller display font.** Measure a Latin subset with the
   required weights, punctuation, accents and sterling sign under the
   existing OFL. Keep fallback metrics stable. Saving 20 kB modelled
   about 150 ms. Retain the current font if coverage or CLS suffers.
4. **Profile layout and defer optional prefetches last.** Inspect the
   below-fold shape SVGs during style and layout before adding more DOM.
   No timing saving is assumed. Suppressing route prefetch in a separate
   diagnostic removed about 101 kB from the full load. Those requests
   followed observed LCP, so count zero towards the LCP target.

As a cross-check, three cold request-blocking runs per group gave median
LCP of 2.03 s with initial JS blocked, 2.74 s with the Motion chunk
blocked and 2.71 s with the font blocked. All kept the same LCP element.
Blocking scripts also prevents normal hydration and later requests.
They indicate sensitivity only.

The combined 4 kB Motion, smaller font and single-poster scenario yielded
2.476, 2.482 and 2.483 s. The same replay on Stage 2 yielded 2.500,
2.462 and 2.452 s. That leaves little margin for new work. Repeat
cold runs on the real build, confirm the poster wins LCP, zero film
requests, CLS 0 and TBT ≤200 ms. Check the Stage 4 budgets through LCP
of 350 kB total, 180 kB JS, 45 kB CSS and 45 kB fonts.
