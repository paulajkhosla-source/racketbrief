# RacketBrief design direction

A visitor should be able to choose a route, recognise a racket and see its trade-offs before reading a paragraph. The first three templates test those decisions at different scales. Adidas is the third because its previous first screen spent 133 words introducing a range that was barely visible.

## Art direction

Use the film as the visual reference. Set bold, closely spaced Bricolage headlines against ink navy, with lime for the primary action. Use cobalt courts, white line markings and pale blue backgrounds behind product cutouts. Reserve the brighter flat illustrations for navigation. Keep actual models photographic, handles visible, with the original credits. Use the existing local font, catalogue, films and image manifest. No new photography, retailer collection or stock assets.

Each screen has one main subject. The first tap should have a predictable outcome. Show a number with its unit, a shape with its name, a price with the shop and date. Preserve uncertainty, stock status, disagreement and the exact affiliate disclosure. A missing spec has no value, diagram or filled bar. Keep calculated feel separate from published measurements.

## At this checkpoint

- **Home** — Let the silent film fill the opening, with one short headline, a finder anchor and a browse link. Immediately below it, four illustrated actions form a two-by-two phone grid and a single desktop row. Remove the introductory copy, separate upgrade banner and repeated statistics. Make the daily selection an interactive photo feature.
- **GB top 10 on home** — Use ranks, player names and verified racket links as a compact scoreboard. Show photos only for catalogue matches. Keep gaps, brand-only qualifications and separate men's and women's tabs. Put the evidence behind a source control.
- **Racket detail** — Let the cutout fill a court-blue product view, with a larger photo on request. Show the model, an illustrated strip of published specifications, price status and comparison actions together. Use aligned bars for estimated feel. Keep the rule contributions, spec sources and longer caveats available on demand. Stack each source with its value on phones. Shorten the retailer list and give similar rackets comparable visual weight.
- **Brand** — Trade the introduction for a photographic range, adult model count and dated price span. Give ranked products space in a two-column phone grid. Keep shop links and original ranks visible when sorting by price. Tuck the ranking explanation, secondary details and longer list behind controls. The catalogue link also includes junior models.
- **Navigation** — Only these three templates use the wide header and compact footer. Keep the data date, exclusions and credits link visible. Group the longer source and privacy notes in a disclosure.

## Later, subject to review

- **Finder** — Pair each choice with a court position, weight cue, ball or racket outline. Show one question, progress, the selected value and live matching count. Preserve all four journeys and keyboard controls.
- **Results** — Lead with the first product, price and fit. Use the same scales for each pick and the target. Keep one benefit and one trade-off visible. Expand the calculation, alternatives and additional offers individually.
- **Compare** — Align photos, names and UK prices over the same scales. Highlight differences with text as well as colour. Keep the labels in view, with linked evidence in expandable rows. Preserve the shareable comparison URLs.
- **Guides** — Start with the relevant shape, budget or level and put the first picks on screen. Retain the inclusion criteria, advice and frequently asked questions in labelled sections. Keep crawlable links and structured data.

## Components and earlier work

Keep the partial Stage 4 changes. FilmPlayback already handles poster decoding, idle start, phone autoplay, manual pause, visibility, data saving, reduced motion and both build switches. Keep ShapeStory, ShapeOutline and the keyboard-aware sequence with a static alternative. Use the smaller catalogue projections, compare entries and GB display data as supplied. Keep the axe checks. Reuse the photo component without its default frame where the layout provides one. Use native links, buttons, disclosure elements and CSS modules. Keep the scoring engine, affiliate defaults, photo takedown list and upgrade URL guard unchanged.

## Performance and access

Aim for mobile performance ≥90, accessibility 100, LCP ≤2.5 s and CLS 0 on each example. Competing product images, extra client code and font swaps can delay paint. Prioritise the responsive home poster, reserve the same space for playback, defer lower photos and keep catalogue records on the server. Reserve space for controls, images and charts before hydration. Test both themes, keyboard focus, narrow screens and changes to reduced motion. Check the actual LCP element, cold mobile Lighthouse results and word counts on the production build. A smaller word count is useful only if essential choices and disclosures remain easy to find.

The initial trials put NOX and Adidas just over 2.5 s. Preload the 800-weight wordmark font used across the site. On small phones, preload the existing 400 px racket detail image and request the 800 px view on zoom. On brand pages, prioritise the centre racket before requesting the side photos and the rest of the grid.
