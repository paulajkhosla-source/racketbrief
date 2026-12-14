STAGE 2 REPORT
==============

14 December 2026 · video-refresh · uncommitted on aeaa847

1. Files

Section 3 lists all 16 application files. Extended tests/affiliate.test.ts
and app/e2e/affiliates.spec.ts. Added app/e2e/fixtures/affiliate.ts and
docs/visual-refresh/{LCP-NOTES,STAGE2-REPORT}.md.

2. Verification

- In app, pnpm build generated 1,086/1,086 pages and pnpm typecheck passed.
- At root, pnpm test passed 128/128 (+4).
- In app, E2E_PORT=3199 npx playwright test passed 110/110 (+22).
  An initial server outage caused 78 failures. Both complete reruns passed.
  No existing assertion changed.
- git diff --check passed. app/next-env.d.ts matches the original.
- Local production returned a direct, indexable 200 with nine rows without
  JS, one sitemap entry and this self-canonical
  https://racketbrief.xyz/upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027
- No page overflow at 320, 390, 768 or 1440 px in either theme. Credits
  search, keyboard pagination (50 rows), #balls and removal contact passed.

3. Disclosure and label fixes

Paths are relative to app/src. Components use .tsx.

- lib/affiliate.ts:32–34,195–202 and components/RetailerLink:17–65.
  Next inlines the existing flag consistently. Each destination determines
  its label and rel. Affiliate links show “Affiliate link” with “sponsored
  nofollow noopener”. Plain links use “noopener noreferrer”. The unchanged
  disclosure precedes prices wherever an affiliate link appears.
- app/rackets/[id]/page.tsx:296–326,370–372. Removed the nested paragraph.
  The plain label checks the button’s offer. Shoppers see the cheapest shop
  alongside any different preferred retailer and its own price.
- components/CompareView:67–70,136,530–558 and app/balls/compare/page.tsx:32,53,75.
  Fixed late racket disclosure, unlinked euro offers triggering it and
  missing ball disclosure.
- app/results/all/page.tsx:102, components/RankedListView:123,305,
  ResultsView:183–192,220,733–751, LandingView:23–35 and LandingRacketRow:67.
  Disclosure now includes dearer preferred links and excludes hidden,
  filtered and off-page offers.
- lib/ballView.ts:31–40, new components/balls/BallPriceLinks:7–28,
  components/balls/BallBrowser:107,137, app/balls/best/[slug]/page.tsx:42,68
  and app/balls/[id]/page.tsx:118,226. Paired each shop with its pack
  and unit price. Moved disclosure above the headline.
  components/balls/ScoreChip:16–18 wraps long labels at 320 px.

Isolated tests cover £179.99 direct versus £181.99 affiliate, £1 versus
£2 per ball, exact disclosure order, link targets, rel, labels, raw HTML
and ranking parity. AFFILIATE_LINKS_ENABLED stays off by default. Approval,
buying and ranking rules are unchanged.

4. Lighthouse and mobile home LCP

Lighthouse 12.8.2, Chrome 157, three cold runs. Home medians went from
94 to 93 Performance, 3.007 to 2.965 s LCP and 94 to 153 ms TBT.
One TBT run per build exceeded 200 ms (294 and 225 ms). LCP remains
465 ms over target. Accessibility was 100 and CLS 0 throughout.

Initial JS stayed at 204,696 bytes transferred and 646,603 decoded.
CSS, font and images were identical. Transfer by observed LCP rose one
byte (compressed HTML), 354,341 → 354,342. Full transfer rose from
456,360 to 456,504 bytes, mainly a later racket detail prefetch.

Mobile finder scored 86/94/94, missing 90 once. Oxdog scored 96/95/97.
All three desktop pages scored 100.

HTML preloads the 23.3 kB HEAD Gravity Evo (2027) WebP. It won all six
mobile runs without needing hydration. Baseline run two spent 103 ms
transferring it and 1,920 ms waiting to paint in simulation. JS, adjacent
photos and the swap font compete for bandwidth. Layout adds work.
Lighthouse estimates zero LCP gain from unblocking CSS.

Stage 3 priorities from trace replay, with overlapping savings.

1. Defer Motion across the showcase, counter and providers (225–300 ms).
2. Load one 25 kB poster and delay daily photos (79–150 ms).
3. Test a 20 kB font reduction with full coverage (about 150 ms).
4. Profile layout. Later prefetches cost 101 kB with no assumed LCP gain.

Combined Stage 2 replay gave 2.462 s median. Verify on the real hero.
LCP-NOTES.md records the method, load chain and individual runs.

5. Navigation

Yes, Stage 1 deliberately used the hamburger through 1279 px.
SiteHeader.tsx:83–94,102,130,163,174 switches at xl (1280 px).
flows.spec.ts:51–78 tests the 768 px menu. STAGE1-REPORT.md records
the shell work without specifying the breakpoint.

The 64 px header keeps 44 px controls and reserves the Compare badge.
At 768, 1024 and 1279 px, links need 644.25 px against 387.13, 643.13
and 771.13 px available. Finder, Browse, Balls, Guides, Compare, Upgrade
check, How we rank and About measured 62.6, 69.2, 51.5, 66.3, 107.1,
120.1, 106.9 and 60.5 px respectively. The full row needs 1025.13 px.
1280 is conservative and avoids wrapping at 1024. Unchanged.

6. Packages

None installed. No paid assets.

7. Deviations and limitations

Included shortlist and landing pages because they link to shops. Fixed
existing 320 px overflow on ball price cards. The reduced-motion hydration
warning in TiltCard and TargetRadarOverlay on the upgrade shortlist also
occurs on aeaa847. Left it for Stage 5. No changes to STAGES.md, homepage,
photos, image pipeline or takedowns. No LCP fixes, commit, push or deployment.

8. Stage 3

Render an original silent six-second loop offline with pinned NumPy,
OpenCV and FFmpeg. Verify 144 frames at 24 fps, portrait and wide WebM/MP4,
matching AVIF/WebP posters, size limits, licences and a contact sheet.
Lead with one eager poster, live H1 and reachable #find-options link,
then all four choices, immediate counts and daily picks. Require poster
LCP, zero video requests and zero CLS. Playback starts in Stage 4.
