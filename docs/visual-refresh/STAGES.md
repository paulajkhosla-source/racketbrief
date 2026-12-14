# RacketBrief visual refresh stages

## Decisions override

[Paul’s decisions of 14 December 2026 at 19:06](DECISIONS.md) override the original plan.

- Stage 1 protects the Oxdog comparison with a guarded HTTP 301 if a refresh removes either racket.
- Stage 2 covers retailer disclosures and affiliate honesty only. Keep product photos unchanged
  and continue takedowns through `data/images/takedown.json`.
- Stage 3 leads with the film hero, followed immediately by all four finder choices.
  Keep the finder link within easy reach on mobile and prevent layout shift.
- Stage 4 defaults to silent autoplay on phones subject to the playback checks.
  Keep the poster as the LCP element, a mobile tap-to-play flag and a global poster-only rollback.
- All stages are preview only. Nothing goes to main until Paul authorises it.

## Scope

These six stages cover section 7 of the 14 December plan. Start at `b2e6b31` on
`video-refresh`. Paths are relative to this worktree. Components live in
`app/src/components/`, libraries in `app/src/lib/` and routes in `app/src/app/`.
Each stage ends with its own checks and the shared checks below. Stop at the
end of Stage 1 for this build.

## Checks for every stage

Run against the worktree catalogue. Keep the engine, seed and social exports
unchanged. Use the installed dependencies and a dedicated Playwright server.

```sh
(cd app && pnpm build && pnpm typecheck)
pnpm test
(cd app && E2E_PORT=3199 npx playwright test)
git diff --check
```

Restore `app/next-env.d.ts` to its initial contents if Next rewrites it.
Keep all 124 unit and 88 browser cases from the Stage 1 follow-up passing,
plus new coverage. Record any replacement of obsolete assertions in the
relevant report.

Stop the dev server. Run `cd app && pnpm exec next start -H 127.0.0.1 -p 3198`
for production checks. Use the audit's Lighthouse 12.8.2 and Chrome with
`--chrome-flags="--headless=new --no-sandbox" --output=json --output=html`
against localhost, saving output inside the worktree. Test home, `/find/first`
and the Oxdog path below on mobile and with `--preset=desktop`. Require mobile
Performance ≥90, Accessibility 100 and CLS 0.000. Aim for LCP ≤2.5 s and TBT
≤200 ms. The full release matrix follows in Stage 6.

Keep all four paths from `/#find-options` (first, upgrade and like quizzes,
plus the separate `/upgrade` checker) and both GB lists with real ranks and
sources. Keep `/image-credits` with its footer and sitemap links. Preserve
the exact affiliate and disclosure wording except for the Stage 2 fixes.
Check mobile first, keyboard, both themes, reduced motion and no unexpected
layout shift. Use only free assets and retain licences for new assets.
Do not commit, push or deploy as part of this work.

## Stage 1 — Baseline, search protection and shared shell

**Goal** (01, 02, 04 and the contrast fix from 07). Capture the current site,
protect its search entry and fix legibility before changing any journeys.
Bring the low-risk shell work forward so typography and navigation can be
measured independently of imagery, retailer links and film.

**Files** — `app/next.config.ts`, `oxdogUpgrade.ts`, `tests/{redirects,upgrade}.test.ts`,
`app/e2e/{upgrade,gb-top10,flows}.spec.ts`, `upgrade/page.tsx`, `globals.css`,
`layout.tsx`, local Bricolage Grotesque
Latin WOFF2 and OFL, `app/THIRD_PARTY.md`, `SiteHeader`, `SiteFooter`,
`ThemeProvider`, `GbTop10`, home `page.tsx` and the current `HeroShowcase`
(small-screen fit, contrast and reduced motion only) and
`docs/visual-refresh/`. Inspect `seo.ts`,
`upgradePairs.ts`, `upgrade/[pair]/page.tsx` and `sitemap.ts`.

**Accept when**

- Production HTML, traces and 390 × 844 and desktop screenshots cover home,
  first results, upgrade and comparison before edits. Keep bulky evidence
  locally under ignored `screenshots-review/`. Compare Lighthouse before and after.
- While both racket IDs exist in the catalogue,
  `/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027`
  appears in `app/.next/prerender-manifest.json`, returns a direct 200
  and is indexable in headers and HTML. With JS disabled check title, ordered
  names, verdict, nine rows, self-canonical, OG URL and last breadcrumb on
  `https://racketbrief.xyz`. Require the curated direction, a direct
  link from the picker and detail links, one sitemap entry, no reverse, ≤300
  pairs and the existing 404 and unlisted noindex cases. Repeat on data refresh.
- Check the committed catalogue when loading the config on each rebuild.
  Only add a redirect for that exact comparison if either ID is absent
  from the full catalogue. A sample or missing file cannot establish removal.
  Send a 301 to `/rackets/<surviving-id>` if one remains, or `/upgrade` if
  neither remains. A change in sitemap selection alone must never trigger it.
  Unit-test the guard with missing-racket fixtures. Check the actual HTTP
  status and destination without following redirects, and keep the end-to-end
  checks for the direct 200 with both rackets present.
- Verify ≥4.5∶1 for small GB text including ranks and confidence labels
  after row opacity in both themes. Check 320, 390, 768 and 1440 px, focus,
  menu dismissal, 64 px header fit, font fallback and reduced motion.

**Still passing** — Shared checks, current hero and product switching,
finder anchor offsets, skip link, `rb-theme`, `rb-compare-v1`, print styles,
analytics and verification metadata including Impact's value attribute.

## Stage 2 — Retailer disclosures only

**Goal** (03). Explain affiliate links clearly and show shoppers the true
lowest price alongside any different preferred offer.

**Files** — `RetailerLink`, `RankedListView`, `CompareView`, racket detail and
ball price routes, `tests/affiliate.test.ts` and `app/e2e/affiliates.spec.ts`.

**Accept when** — Test with affiliate links off and with an isolated fixture
that enables them and offers a cheaper direct link alongside a dearer affiliate
offer. Check the exact disclosure before prices, accurate link labels and
`rel` values, valid paragraph structure and unchanged ranking.

**Still passing** — Shared checks, Stage 1 URL tests, image removal route,
credits search, 50-row pagination and `#balls`. Keep production flags intact.

## Stage 3 — Original film assets and static homepage

**Goal** (05, 06 and the home part of 10). Render the silent loop offline.
Lead the homepage with the film hero using its first frame and live copy.
Put all four finder choices directly below it, then facts, daily selection,
GB, shapes and guides. Keep this order in the server page.

**Files** — `tools/film/render.py`, pinned tool versions and QA,
`app/public/films/light-{p,w}-v1.{webm,mp4,avif,webp}`, `app/THIRD_PARTY.md`,
home `page.tsx`, `FilmHero`, `HomeEntryCards`, `HeroShowcase`, home `CountUp`
usage, `globals.css` and `app/e2e/flows.spec.ts`.

**Accept when** — Use NumPy, OpenCV and FFmpeg. Verify with `ffprobe -count_frames -show_streams`
and a contact sheet. Require 640 × 800 and 1280 × 720, 144 frames at 24 fps,
no audio, matching posters and seamless loops. WebM/MP4/AVIF/WebP limits
in decimal kB are 425/550/25/40 portrait and 800/1200/45/70 wide. Check
one eager poster as the LCP element, zero video requests, no layout shift,
immediate counts, one H1 and anchors clear of the header. Keep a compact
primary link to `#find-options` in the hero copy, visible within or very close
to the first mobile viewport where practical. Replace only the obsolete hero
product y<680 test with poster, CTA and relocated daily checks. Record it.

**Still passing** — Shared checks, Stages 1–2, three pressed-state featured
buttons, active detail link, sample state, dates, disclosure and WebSite schema.

## Stage 4 — Playback, shapes and GB interactions

**Goal** (07 and early 11). Enhance the still homepage with optional motion.
Default to silent autoplay on phones and desktop when the checks below pass.
Provide a build flag for mobile tap-to-play and a separate global poster-only
rollback. Keep all copy in HTML.

**Files** — `FilmPlayback`, `FilmHero`, `ShapeStory`, `ShapeOutline`,
`RacketVisual`, `GbTop10`, `gbTop10.ts` and JSON-free display helpers,
home route, `app/next.config.ts`, `app/THIRD_PARTY.md` and
`app/e2e/{motion,gb-top10,accessibility}.spec.ts`.

**Accept when** — Check one crop and supported encode only after poster paint,
load, idle and ≥50% visibility. Test keyboard Play/Pause, refusal, retry,
offscreen, hidden tab, manual pause, live preference changes and cleanup.
No automatic film requests for Save-Data, slow data, `prefers-reduced-motion`,
offscreen anchor or other pages. Reduced motion detaches sources and leaves
static content. Verify both switches, requests and the poster’s continued
role as the LCP element. Playback must leave the finder link and four choices
in place without layout shift. Budget ≤350 kB through mobile LCP
(JS 180, CSS 45, fonts 45) and ≤8 kB added compressed home JS. Check shape
values against `RULES`, caveat, focus, filters and static fallback. Exercise
GB arrows, Home and End and exclude hidden evidence from HTML and bundles.

**Still passing** — Shared checks and Stages 1–3, including the no-JS poster
and links, both GB lists and contrast. No social footage or third-party clips.

## Stage 5 — Finder, upgrades and shopping

**Goal** (08 and related 10). Lead with the verdict, question or best match
and reduce client data without changing recommendations.

**Files** — `upgrade/`, `find/`, `results/`, `rackets/`, `compare/`,
`UpgradePicker`, `QuizFlow`, `ResultsView`, `RankedListView`, `CatalogueBrowser`,
`CompareView`, `FeelBars`, `FitDots`, `TargetRadarOverlay`, `TiltCard`,
popovers, `slim.ts`, parity tests and `app/e2e/{flows,upgrade,seo}.spec.ts`.

**Accept when** — Compare projected counts and ranking against the engine.
Exercise quiz focus, back, prefills, duplicate prevention, profile URLs,
first article y<360, full lists, search, sort, pagination, print and tray
restore. Check price and conflict details, four-column keyboard scrolling,
visible row headers and reduced motion. Replace brittle structural and price
selectors with roles or stable IDs while retaining values and brand mixing.

**Still passing** — Shared checks, Stages 1–4, catalogue links, unknowns,
structured data, noindex rules and no film on decision pages.

## Stage 6 — Remaining routes and release checks

**Goal** (09, remaining 10–11 and 12). Finish editorial and ball pages and
prepare evidence for a separately authorised release.

**Files** — `LandingView`, `LandingRacketRow`, `best/`, `brands/`, `balls/`,
`components/balls/`, information, policy and credits routes, `not-found.tsx`,
`og.png/route.tsx`, `site.ts`, `robots.ts`, `app/next.config.ts`, `app/e2e/`,
`app/lighthouserc.cjs`, local scripts, `app/package.json`, its lockfile and
release notes.

**Accept when** — Verify the section 2 route matrix including dated evidence,
units, guide ordering, contact, removal, host exceptions, redirects, 404s,
schema and JSON tracing. Run all suites and axe checks. With production on
3100 use `pnpm --dir app exec lhci autorun --config=./lighthouserc.cjs`
locally, filesystem output only. Require the shared thresholds on each of
five cold mobile runs per template including all quizzes, populated results,
comparisons, Oxdog and credits. Check 200% zoom, VoiceOver, TalkBack, disabled
JS and media failures. Rehearse the poster switch and rollback.

**Still passing** — All previous stages. Paul confirms host eligibility
and rollback version. Hold release for failed route or disclosure checks
or missing licences for new assets. After a separately authorised rollout,
verify the live URL, media types, caching and ranges, then monitor Search
Console and field performance (p75 INP ≤200 ms when available).
