# RacketBrief visual refresh decisions

Paul’s decisions, 14 Dec 2026, 19:06, relayed verbatim by Builder.
The stage notes below each quotation show where it applies in [STAGES.md](STAGES.md).

> (1) Keep product photos exactly as they are now. Takedowns continue to go through data/images/takedown.json. NO photo-licence or image-permission work is needed. So drop the old Stage 2 "image permissions" work (approved-ID list, placeholders, deploy-output exclusion). Keep the retailer-disclosure and affiliate-honesty fixes from that stage as a smaller stage, because those are about honesty wording, not photos.

**Stage 2** becomes “Retailer disclosures only”. The existing photo and takedown arrangements apply throughout.

> (2) Autoplay the silent loop on phones too, still respecting prefers-reduced-motion (and the plan's other gates such as Save-Data). The poster stays the LCP element. Keep the build/config flag so mobile autoplay can still be flipped to tap-to-play, and keep the global poster-only rollback.

**Stage 3** establishes the poster as the LCP element. **Stage 4** adds playback, its safeguards and both switches.

> (3) Lead with the video hero and put the finder BELOW it. This overrides the plan default of finder-first. Keep all four finder options, directly under the hero, and keep the "no layout shift, CTA reachable" requirements (the primary finder link should still be visible or very close in the first mobile viewport where practical, for example a compact CTA over the hero copy that anchors to #find-options).

**Stage 3** sets the homepage order and finder link position. **Stage 4** preserves both during playback.

> (4) If the Oxdog pair drops out of the data after a refresh, then /upgrade/oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027 must 301-redirect to the nearest sensible page (for example the matching racket/brand page if one racket still exists, otherwise /upgrade). Implement this as a GUARDED redirect plus tests: while the pair exists it must keep rendering normally (200, indexable, canonical, in sitemap, nine rows), and the redirect must apply only when the pair is genuinely absent. Check what status code your mechanism really returns. A page-level redirect() or permanentRedirect() in the App Router gives 307/308, not 301, so if a true 301 is needed use a data-aware entry in next.config.ts redirects (computed at config load from the committed data, which only changes on a rebuild anyway) or another mechanism, and test the real status code. Add a unit test of the guard logic with a fixture that lacks the pair, and an e2e or build-level check that the normal case is unaffected. This is part of "locking the Oxdog URL" in Stage 1, so it belongs in Stage 1.

**Stage 1** protects the Oxdog URL and tests the actual HTTP responses with and without the pair.

> (5) Preview only. Nothing goes to main until Paul says so. (No action needed from you.)

**All stages** remain preview only until Paul authorises release. This build stops at Stage 1.
