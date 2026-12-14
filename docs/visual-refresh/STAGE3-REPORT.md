STAGE 3 REPORT

14 December 2026 · video-refresh · local preview on a402600
All mobile homepage targets met. Changes are uncommitted. No push, deployment,
Git configuration change or change to main or production.

1. Affiliate flag

No mismatch. The env mapping in app/next.config.ts inlines the direct
process.env access even without NEXT_PUBLIC_. With the flag unset, four
browser chunks and two SSR chunks used (a?a.AFFILIATE_LINKS_ENABLED:"")==="true".
With AFFILIATE_LINKS_ENABLED=true the fallback was "true". Browser examples
are 1ecdd_9bs9fdl.js and 1b0pujwez8b14.js respectively. On /balls the
sponsored link count in server HTML and after filtering away and back was
0/0 and 1/1, with no hydration errors. Added a BallBrowser regression test.
The existing code and off default stand.

2. LCP work

Deferred the comparison tray and Motion, kept reduced-motion settings, used
CSS for daily effects and rendered counts immediately. One high-priority
poster loads before playback. Daily photos wait until nearby. Split Bricolage
into static 700 and 800 weights, retaining all 226 characters. Home loads
21,056 font bytes instead of 40,908. The 800 face uses optional display to
avoid a late swap. The fallback can remain on a slow first visit.
Deferred optional catalogue and finder prefetches and combined SVG holes
into paths. Shape section nodes fell from 605 to 241. No LCP item skipped.

3. Files

app/src/app — page.tsx, layout.tsx, globals.css, fonts/bricolage-grotesque-latin.woff2
and fonts/bricolage-grotesque-latin-bold.woff2.
app/src/components — FilmHero, FilmPlayback, CompareDock, CompareProvider,
HeroShowcase, HomeEntryCards and RacketVisual (.tsx). Removed unused CountUp.tsx.
app/e2e — affiliates.spec.ts, flows.spec.ts and motion.spec.ts.
app/THIRD_PARTY.md, tools/film/{.gitignore,README.md,render.py,qa.py},
docs/visual-refresh/STAGE3-REPORT.md and the eight assets below.

4. Media

Only the teardrop diagram from frame zero of
/workspace/racketbrief/tiktoks/assets/r5-shapes-and-how-we-rank.mp4 was
used. The copy in tools/film/src/ is ignored. Original lighting, ball and
court graphics. Each video is six seconds, 144 frames at 24 fps, no audio.
Both posters match frame zero. All sizes are bytes and within budget.

app/public/films/       Dimensions   Codec       Bytes
light-p-v1.webm         640×800      VP9       372,114
light-p-v1.mp4          640×800      H.264     416,453
light-p-v1.avif         640×800      AV1        11,891
light-p-v1.webp         640×800      WebP       24,998
light-w-v1.webm         1280×720     VP9       734,678
light-w-v1.mp4          1280×720     H.264     679,354
light-w-v1.avif         1280×720     AV1        17,710
light-w-v1.webp         1280×720     WebP       38,408

5. Verification

In app, pnpm build passed (1,086/1,086 pages) and pnpm typecheck passed.
At root, pnpm test passed 128/128. In app, E2E_PORT=3199 npx playwright test
passed 124/124 across desktop and mobile on a complete rerun after an
interruption. git diff --check passed. app/next-env.d.ts matches the original.
python3 tools/film/render.py and qa.py passed, including ffprobe -count_frames
-show_streams, poster comparisons and loop joins. Reviewed contact sheets.
No gb-youtube files in the diff or output. Product photos and guard unchanged.

Local next start returned a direct 200, nine rows and one sitemap entry for
the Oxdog comparison with this self-canonical
https://racketbrief.xyz/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027

Verified keyboard controls, refusal and retry, visibility, MP4 fallback,
both switches and no-JS links. Reduced motion requested zero videos.
Save-Data and slow connections wait for Play. The finder link was in view
at 320×568 and 390×844. All four choices immediately follow the film.

6. Lighthouse

Lighthouse 12.8.2, headless Chrome 157, local next start, no concurrent render.
Three cold mobile home runs per build. Medians, rounded to the nearest ms.

Build           Performance   Accessibility     LCP      TBT    CLS
a402600              93            100        2.969 s   141 ms   0
Stage 3              98            100        2.245 s   112 ms   0

All three final runs met all four targets. The portrait AVIF won LCP every
time, before the video request. TBT was 41 ms below the recorded Stage 2
median of 153 ms. Transfer through observed LCP fell from 354,338 to 236,308
bytes, including JS down from 204,696 to 160,648. The first film build
measured 211 ms median TBT before the SVG and prefetch changes.

Single spot checks gave mobile finder 91/100 and Oxdog 98/100. Finder LCP
2.869 s and TBT 230 ms remain above the aims. All three desktop pages scored
100/100. CLS was zero throughout the final checks. Evidence is under the
ignored screenshots-review/stage3/ directory.

7. Packages

None installed. Existing free tools and OFL font only.

8. Deviations

Playback moved forward from Stage 4 as requested. FILM_MOBILE_AUTOPLAY=false
requires a tap on phones. FILM_POSTER_ONLY=true disables playback globally.
Both need a rebuild. Replaced only the obsolete y<680 hero product check in
flows with poster, finder and relocated daily checks. Local preview only.

9. Stage 4

Complete shape interactions and GB keyboard navigation, keep hidden evidence
out of client bundles and recheck playback, accessibility and transfer budgets.
