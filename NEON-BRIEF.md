# RacketBrief — build brief for Gemini Neon (round 1)

You are building the web app for **RacketBrief**, a UK padel racket finder. Builder (another agent) owns the data
pipeline and the recommendation engine; **you own the Next.js app and its design**. Work only inside
`/workspace/racketbrief/app`. Do not touch `/workspace/racketbrief/engine`, `/workspace/racketbrief/pipeline`
or `/workspace/racketbrief/data` (read them, import them, never edit them).

Hard rules: no git remote, no push, no deploy, no sign-ups, no paid services, no analytics scripts, no external
fonts/CDNs at runtime (self-host fonts via `next/font/local` or `next/font/google`, which downloads at build time — fine),
no affiliate tags, no API keys. British English everywhere ("colour", "favourite", "£").

## Product in one line
"Tell us the racket you love, or how you play, and we'll tell you in plain English what to buy in the UK today, why,
and what you give up." Positioning: honest, transparent, coach-like. Not a shop. Rules choose; nothing is paid placement.

## Stack
- Next.js (latest, App Router, TypeScript, `src/` dir), React Server Components where sensible, static generation
  for catalogue and racket pages (`generateStaticParams`). pnpm. Tailwind CSS v4 is fine, or CSS modules — your call,
  but it must look bespoke, not template-y.
- Motion: `motion` (Framer Motion) is allowed. Respect `prefers-reduced-motion`.
- Tests: Playwright for key flows (I will also add Vitest for the engine). Put e2e in `app/e2e`.
- Import the engine via a tsconfig path alias `@engine/*` -> `../engine/*` and set `turbopack.root` /
  `outputFileTracingRoot` to `/workspace/racketbrief` so files outside `app/` compile.
- Data: read `../data/catalogue/rackets.json` at build time (server only). Until it exists, fall back to
  `../data/catalogue/rackets.sample.json`. Shape: `{ generatedAt, rackets: Racket[] }`, types in `engine/types.ts`.
  Expect **several hundred to 1,000+ rackets**: lists must be virtualised or paginated, and client bundles must
  not ship the whole catalogue to every page. Ship a slim index (id, brand, model, year, shape, best price, feel
  scores) to the browser for the finder and filters; full detail only on racket pages.
- Engine API (`engine/engine.ts`): `recommend(rackets, profile) -> { picks (max 5), dontBuy, filteredOut, target }`,
  `feel(racket)`, `feelWord(racket, word)`, `FEEL_WORDS`, `RULES` (feel.ts), `WEIGHTS`, `encodeProfile`,
  `decodeProfile`, `bestPrice`. Each pick has `role` (pick / cheaper_twin / budget / other_brand / step_up),
  `fit` (1–5), `reasons[]`, `tradeoffs[]`, `bestPrice`. **Never reorder or re-score picks in the UI.**

## Pages
1. **/** Home. Hero that sells the idea in 5 seconds, then the three ways in as large, tactile cards:
   - **Buying my first racket** (beginners) — 4 taps: budget, arm/elbow, weight comfort, how often you play. No jargon.
   - **Ready to upgrade** (improvers) — 5–6 taps: side of court, level, budget, arm, current frustration
     ("flies long", "lacks punch", "feels heavy", "mishits", "arm tired"), spin yes/no.
   - **Like my racket** (club players) — fuzzy search the catalogue for the racket they love (with year), pick 1–2 things
     to keep (connection, bite, plush, easy power, control, power…), 1–2 things to change (more power, more control,
     softer, lighter, cheaper, more grip), budget and arm.
   Plus a strip showing catalogue size, brands, "prices checked on {date}", and "no brand pays to be listed".
2. **/find/[path]** Quiz. One question per screen, big tap targets, progress bar, back button, keyboard support,
   smooth transitions. A live counter "N UK-stocked rackets match" (not a shifting list). Answers go into the URL.
3. **/results?…** Results from `recommend()`. Max 5 cards: role badge, fit dots, shape silhouette / image, key specs as
   plain-English chips, "Why it fits" (reasons), "What you give up" (tradeoffs), feel radar or bars (power, control,
   manoeuvrability, comfort, grip), confidence badge, "sources disagree" badge when any spec has `conflict`,
   best UK price + "checked {date}" + retailer link + ships-from flag, other prices. Tweak bar: lighter / softer /
   more power / cheaper (re-runs recommend with a modified profile). "Don't buy yet" banner when `dontBuy` is set.
   **Share** button (copies the URL; Web Share API on mobile) and **Print / Save as PDF** (print stylesheet).
   A compare toggle on each card.
4. **/compare?ids=a,b,c** Up to 4 rackets side by side: every spec with source link and checked date, unknowns shown
   as "Not published", conflicts highlighted, feel bars, prices. Sticky header on scroll, horizontally scrollable on mobile.
5. **/rackets** Browse everything: filters (brand, year, shape, balance, weight range, face, core, surface, level,
   audience, price range, UK in stock, touch), sort (best match to nothing = name, price, newest, power, control,
   comfort), search, result count, URL-synced filters, fast on 1,000 items.
6. **/rackets/[id]** Racket detail: hero, full spec table with provenance (source, link, date, confidence), feel model
   breakdown showing which rule produced each score, price table, "Similar rackets" (use `recommend` with path "like",
   likedId = this id, keep []), compare button.
7. **/how-we-rank** Publishes the feel model and weights by rendering `RULES`, `WEIGHTS`, `FEEL_WORDS`, model
   versions, and the "spec-based approximation, not lab-tested" caveat. Clear and beautiful, not a wall of JSON.
8. **/about** and **/disclosure** — about (independent, UK, how data is gathered, no coach, limitations) and an
   ASA-style disclosure: "We don't earn anything from links today. If we add affiliate links later, they'll be labelled
   'Ad' before you click and will never change the order." Privacy note: no cookies, no tracking, answers live in the URL.
   Footer on every page: "Prices are a dated snapshot from public retailer pages. Specs come from brand and retailer
   pages; unknowns are marked, never guessed."

## Design bar (this matters most — Paul's words: "must be very sexy")
Premium, bold and modern — think Linear / Vercel / Nike Training / Arc: confident typography (a strong display face +
clean sans), generous whitespace, a distinctive brand mark for RacketBrief, a rich but disciplined palette
(suggestion: deep court blue/ink, electric lime ball accent, warm off-white; you may do better), subtle grain or
gradient mesh, glassy layered cards, crisp 1px borders. **Dark and light themes** with a toggle (system default,
no flash). **Rich motion and micro-interactions**: shared-element/layout transitions from quiz to results, staggered
card entrances, springy tap feedback, animated fit dots and feel bars, hover tilt on racket cards, smooth filter
transitions. **Racket imagery**: we may not use retailer photos publicly yet, so build a beautiful **generated SVG
racket silhouette** per shape (round / teardrop / hybrid / diamond) with brand-tinted gradient, hole pattern and a
subtle face texture for rough surfaces — this is the default visual and must look gorgeous. If `imageUrl` is present
AND `process.env.NEXT_PUBLIC_SOURCE_IMAGES === "1"`, show the photo instead (local preview only).
Mobile-first (design at 390px first), thumb-friendly, then a superb desktop layout. Performance: Lighthouse-level
care, no layout shift, fonts self-hosted, images sized, minimal client JS on catalogue pages. Accessibility: focus
states, contrast AA in both themes, labelled controls.

## Copy tone
Plain British English, short, warm, honest. Explain feel words in a tooltip: use `FEEL_WORDS[*].plain` and `.caveat`.

## Deliverables for this round
- `app/` scaffolded and running with `pnpm dev` on port 3100 (`next dev -p 3100`).
- All pages above at least working end-to-end against the sample data, with the design system in place.
- `app/NEON-NOTES.md`: what you built, decisions, anything you need from Builder.
When done, reply with a short summary and the list of files you created.
