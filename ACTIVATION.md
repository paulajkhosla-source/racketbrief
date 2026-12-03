# Activating affiliate links

Links are wired but switched off. A shop URL is rewritten only when all three are true:

1. `AFFILIATE_LINKS_ENABLED=true` in the Vercel project environment (Production), and
2. the programme's `"status"` in `data/affiliates.json` is `"approved"`, and
3. the programme has a non-null deep-link `template`.

Otherwise the plain retailer URL is used, with `rel="noopener noreferrer"`. The helper is `app/src/lib/affiliate.ts`. The `/affiliate-disclosure` page is always live; the short disclosure line next to a price list appears only when at least one affiliate link actually renders. When links are live, affiliate retailers may be listed first (sorted by price within that group), with the others below; headline / "from £X" prices still show the true cheapest offer.

Do not set the env var until the Vercel project is on Pro. Hobby bans commercial use.

## Steps to switch a programme on

1. Confirm the network has approved the programme (and that the site is on Vercel Pro).
2. In `data/affiliates.json`, set that programme's `"status"` to `"approved"`.
   - **Awin** (publisher 3175919): the template is already in place. Mid is the advertiser ID.
   - **CJ / Padel Nuestro** (advertiser 5233286, publisher CID 8144600): fill `cj_pid` with the website/PID CJ issues. If CJ requires the PID in the path, replace the `8144600` segment in the template. The current template is `https://www.anrdoezrs.net/links/8144600/type/dlg/{encoded_url}`.
   - **Impact / Wilson** (account 8238900, property 9260810): the template is `null` until a tracking link format is issued. Put the deep-link template in `template`, using `{encoded_url}` for the destination.
3. Set `AFFILIATE_LINKS_ENABLED=true` in Vercel → Project → Settings → Environment Variables (Production). Do not use a different name; `next.config.ts` inlines this variable so client components see the same flag.
4. Redeploy (pages are generated at build time).
5. Check a racket page that lists an approved retailer: the href should go via `awin1.com` or `anrdoezrs.net` (or the Impact domain), `rel="sponsored nofollow noopener"`, and the disclosure line should show by the prices.
6. When links are live, update the wording on `/disclosure` ("No affiliate links are live in this build") and any matching assertions in `tests/legal-pages.test.ts` and `app/e2e/flows.spec.ts`.

To roll back: delete the env var (or set a programme back to `"pending"`) and redeploy. Every affected link reverts to the plain URL.
