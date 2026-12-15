import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { bestPrice, rankAll, recommend } from "../engine/engine";
import type { Racket } from "../engine/types";
import type { Ball } from "../engine/balls";
import { ballPriceOffers } from "../app/src/lib/ballView";
import {
  outboundLink,
  affiliateEnabled,
  hasAffiliateLink,
  sortPricesForDisplay,
  preferredBuyOffer,
  summaryOffers,
  AFFILIATE_DISCLOSURE_LINE,
  AFFILIATE_REL,
  PLAIN_REL,
  type AffiliateRegistry,
} from "../app/src/lib/affiliate";
import live from "../data/affiliates.json";

const awinTemplate =
  "https://www.awin1.com/cread.php?awinmid={mid}&awinaffid=3175919&ued={encoded_url}";
const cjTemplate = "https://www.anrdoezrs.net/links/8144600/type/dlg/{encoded_url}";

function mk(overrides: Partial<AffiliateRegistry["programmes"][number]>[] = []): AffiliateRegistry {
  const base: AffiliateRegistry = {
    networks: {
      awin: { publisherId: "3175919" },
      cj: { cid: "8144600" },
      impact: { accountId: "8238900", propertyId: "9260810" },
    },
    programmes: [
      {
        id: "padel-market",
        network: "awin",
        name: "Padel Market",
        advertiserId: "24562",
        status: "pending",
        retailerIds: ["padelmarket"],
        domains: ["padelmarket.com"],
        template: awinTemplate,
      },
      {
        id: "padel-nuestro",
        network: "cj",
        name: "Padel Nuestro (EU)",
        advertiserId: "5233286",
        status: "pending",
        retailerIds: [],
        domains: ["padelnuestro.com"],
        cj_pid: "",
        template: cjTemplate,
      },
      {
        id: "wilson",
        network: "impact",
        name: "Wilson",
        advertiserId: "1314208",
        status: "pending",
        retailerIds: ["wilson"],
        domains: ["wilson.com"],
        template: null,
      },
    ],
  };
  for (const o of overrides) {
    const i = base.programmes.findIndex((p) => p.id === o.id || (o.advertiserId && p.advertiserId === o.advertiserId));
    if (i >= 0) base.programmes[i] = { ...base.programmes[i], ...o };
    else base.programmes.push(o as AffiliateRegistry["programmes"][number]);
  }
  return base;
}

const url = "https://www.padelmarket.com/p/racket?a=1&b=2";
const cjUrl = "https://www.padelnuestro.com/en/product?sku=ab cd";

describe("outboundLink", () => {
  it("returns the plain URL when the flag is off, even if the programme is approved", () => {
    const l = outboundLink(url, "padelmarket", { enabled: false, registry: mk([{ id: "padel-market", status: "approved" }]) });
    expect(l).toEqual({ href: url, rel: PLAIN_REL, affiliate: false });
  });

  it("returns the plain URL when the flag is on but the programme is pending", () => {
    const l = outboundLink(url, "padelmarket", { enabled: true, registry: mk() });
    expect(l).toEqual({ href: url, rel: PLAIN_REL, affiliate: false });
  });

  it("returns the plain URL when the programme is declined", () => {
    const l = outboundLink(url, "padelmarket", {
      enabled: true,
      registry: mk([{ id: "padel-market", status: "declined" }]),
    });
    expect(l.affiliate).toBe(false);
    expect(l.href).toBe(url);
  });

  it("returns an encoded Awin URL and sponsored rel when the flag is on and the programme is approved", () => {
    const l = outboundLink(url, "padelmarket", {
      enabled: true,
      registry: mk([{ id: "padel-market", status: "approved" }]),
    });
    expect(l.href).toBe(
      `https://www.awin1.com/cread.php?awinmid=24562&awinaffid=3175919&ued=${encodeURIComponent(url)}`,
    );
    expect(l.rel).toBe(AFFILIATE_REL);
    expect(l.rel).toBe("sponsored nofollow noopener");
    expect(l.affiliate).toBe(true);
  });

  it("encodes query strings and spaces in the destination URL", () => {
    const l = outboundLink(cjUrl, undefined, {
      enabled: true,
      registry: mk([{ id: "padel-nuestro", status: "approved" }]),
    });
    expect(l.href).toBe(`https://www.anrdoezrs.net/links/8144600/type/dlg/${encodeURIComponent(cjUrl)}`);
    expect(l.href).toContain("ab%20cd");
    expect(l.affiliate).toBe(true);
  });

  it("matches by domain when no retailer id is given", () => {
    const l = outboundLink(url, undefined, {
      enabled: true,
      registry: mk([{ id: "padel-market", status: "approved" }]),
    });
    expect(l.affiliate).toBe(true);
  });

  it("returns the plain URL for an unknown retailer", () => {
    const l = outboundLink("https://pdhsports.com/racket", "pdhsports", {
      enabled: true,
      registry: mk([{ id: "padel-market", status: "approved" }]),
    });
    expect(l).toEqual({ href: "https://pdhsports.com/racket", rel: PLAIN_REL, affiliate: false });
  });

  it("returns the plain URL when the template is missing, even if approved", () => {
    const l = outboundLink("https://www.wilson.com/en-gb/racket", "wilson", {
      enabled: true,
      registry: mk([{ id: "wilson", status: "approved", template: null }]),
    });
    expect(l.affiliate).toBe(false);
    expect(l.href).toBe("https://www.wilson.com/en-gb/racket");
  });

  it("treats an empty template as missing", () => {
    const l = outboundLink(url, "padelmarket", {
      enabled: true,
      registry: mk([{ id: "padel-market", status: "approved", template: "" }]),
    });
    expect(l.affiliate).toBe(false);
  });

  it("only treats the env flag as on for the exact string 'true'", () => {
    expect(affiliateEnabled({ AFFILIATE_LINKS_ENABLED: "true" })).toBe(true);
    expect(affiliateEnabled({ AFFILIATE_LINKS_ENABLED: "1" })).toBe(false);
    expect(affiliateEnabled({ AFFILIATE_LINKS_ENABLED: "TRUE" })).toBe(false);
    expect(affiliateEnabled({})).toBe(false);
  });

  it("hasAffiliateLink is true only when at least one offer would render as an affiliate link", () => {
    const approved = mk([{ id: "padel-market", status: "approved" }]);
    expect(hasAffiliateLink([{ url, retailerId: "padelmarket" }], { enabled: false, registry: approved })).toBe(false);
    expect(hasAffiliateLink([{ url, retailerId: "padelmarket" }], { enabled: true, registry: mk() })).toBe(false);
    expect(hasAffiliateLink([{ url, retailerId: "padelmarket" }], { enabled: true, registry: approved })).toBe(true);
    expect(
      hasAffiliateLink(
        [
          { url: "https://pdhsports.com/x", retailerId: "pdhsports" },
          { url, retailerId: "padelmarket" },
        ],
        { enabled: true, registry: approved },
      ),
    ).toBe(true);
  });
});

describe("shipped registry", () => {
  const programmes = (live as AffiliateRegistry).programmes;

  it("marks only The Padel Ball Co and Mantis Sport UK as approved", () => {
    expect(programmes.length).toBeGreaterThan(0);
    const approved = new Set(["the-padel-ball-co", "mantis-sport-uk"]);
    for (const p of programmes) {
      expect(p.status, p.id).toBe(approved.has(p.id) ? "approved" : "pending");
    }
  });

  it("wraps The Padel Ball Co links with the Awin template and leaves other shops plain", () => {
    const url = "https://thepadelballco.com/products/3-padel-balls";
    const l = outboundLink(url, "thepadelballco", { enabled: true, registry: live as AffiliateRegistry });
    expect(l.affiliate).toBe(true);
    expect(l.href).toBe(
      `https://www.awin1.com/cread.php?awinmid=131687&awinaffid=3175919&ued=${encodeURIComponent(url)}`,
    );
    expect(l.rel).toContain("sponsored");
    const other = outboundLink("https://padelmarket.com/en-gb/products/x", "padelmarket", {
      enabled: true,
      registry: live as AffiliateRegistry,
    });
    expect(other.affiliate).toBe(false);
  });

  it("wraps Mantis Sport UK links with its Awin advertiser ID when the flag is on", () => {
    const url = "https://mantissport.com/products/example-padel-racket";
    const on = outboundLink(url, "mantissport", { enabled: true, registry: live as AffiliateRegistry });
    expect(on).toEqual({
      href: `https://www.awin1.com/cread.php?awinmid=130947&awinaffid=3175919&ued=${encodeURIComponent(url)}`,
      rel: AFFILIATE_REL,
      affiliate: true,
    });
    expect(outboundLink(url, "mantissport", { enabled: false, registry: live as AffiliateRegistry }).affiliate).toBe(false);
  });

  it("leaves the Impact template null and the CJ website PID empty", () => {
    const wilson = programmes.find((p) => p.id === "wilson");
    const cj = programmes.find((p) => p.id === "padel-nuestro");
    expect(wilson?.template).toBeNull();
    expect(cj?.cj_pid).toBe("");
    expect(cj?.template).toBe(cjTemplate);
  });

  it("leaves URLs unchanged when the flag is on because nothing is approved", () => {
    expect(outboundLink(url, "padelmarket", { enabled: true }).href).toBe(url);
    expect(outboundLink("https://www.wilson.com/en-gb/x", "wilson", { enabled: true }).href).toBe(
      "https://www.wilson.com/en-gb/x",
    );
  });
});

type Offer = { url: string; retailerId: string; priceGbp: number | null; inStock: boolean };

function offer(retailerId: string, priceGbp: number | null, inStock = true): Offer {
  const host =
    retailerId === "padelmarket"
      ? "padelmarket.com"
      : retailerId === "wilson"
        ? "wilson.com"
        : `${retailerId}.example`;
  return { url: `https://${host}/${retailerId}-${priceGbp ?? "na"}`, retailerId, priceGbp, inStock };
}

describe("sortPricesForDisplay and preferredBuyOffer", () => {
  const approved = mk([{ id: "padel-market", status: "approved" }]);
  const on = { enabled: true as const, registry: approved };
  const off = { enabled: false as const, registry: approved };
  const list: Offer[] = [
    offer("pdhsports", 80),
    offer("everythingpadel", 90),
    offer("padelmarket", 120),
    offer("cortapadel", 100),
    offer("padelmarket", 95),
    offer("siux", null),
  ];

  it("returns the same array, in the same order, when the flag is off", () => {
    const result = sortPricesForDisplay(list, off);
    expect(result).toBe(list);
    expect(result.map((p) => p.retailerId)).toEqual(list.map((p) => p.retailerId));
    expect(preferredBuyOffer(list, off)).toBeNull();
  });

  it("lists affiliate retailers first when the flag is on, even if they are more expensive, then sorts each group by price", () => {
    const result = sortPricesForDisplay(list, on);
    expect(result).not.toBe(list);
    expect(list.map((p) => p.retailerId)).toEqual([
      "pdhsports",
      "everythingpadel",
      "padelmarket",
      "cortapadel",
      "padelmarket",
      "siux",
    ]);
    expect(result.map((p) => [p.retailerId, p.priceGbp])).toEqual([
      ["padelmarket", 95],
      ["padelmarket", 120],
      ["pdhsports", 80],
      ["everythingpadel", 90],
      ["cortapadel", 100],
      ["siux", null],
    ]);
  });

  it("keeps original order for ties within a group", () => {
    const tied: Offer[] = [
      offer("pdhsports", 80),
      offer("padelmarket", 100),
      offer("wilson", 100),
      offer("everythingpadel", 80),
      offer("padelmarket", 100),
    ];
    const bothApproved = mk([
      { id: "padel-market", status: "approved" },
      { id: "wilson", status: "approved", template: "https://impact.example/{encoded_url}" },
    ]);
    expect(sortPricesForDisplay(tied, { enabled: true, registry: bothApproved }).map((p) => p.retailerId)).toEqual([
      "padelmarket",
      "wilson",
      "padelmarket",
      "pdhsports",
      "everythingpadel",
    ]);
  });

  it("treats pending or template-less programmes as plain, so a mixed list only promotes actual affiliate links", () => {
    const mixed = mk([
      { id: "padel-market", status: "approved" },
      { id: "wilson", status: "approved", template: null },
    ]);
    const prices: Offer[] = [offer("wilson", 70), offer("pdhsports", 60), offer("padelmarket", 90)];
    expect(sortPricesForDisplay(prices, { enabled: true, registry: mixed }).map((p) => p.retailerId)).toEqual([
      "padelmarket",
      "pdhsports",
      "wilson",
    ]);
  });

  it("does not change the true cheapest offer used for a headline price", () => {
    const cheapest = [...list]
      .filter((p) => p.priceGbp != null && p.inStock)
      .sort((a, b) => a.priceGbp! - b.priceGbp!)[0];
    expect(cheapest.retailerId).toBe("pdhsports");
    expect(cheapest.priceGbp).toBe(80);
    const buy = preferredBuyOffer(list, on);
    expect(buy?.retailerId).toBe("padelmarket");
    expect(buy?.priceGbp).toBe(95);
    expect(cheapest.priceGbp).toBeLessThan(buy!.priceGbp!);
    const sorted = sortPricesForDisplay(list, on);
    expect(sorted.some((p) => p === cheapest || (p.retailerId === "pdhsports" && p.priceGbp === 80))).toBe(true);
    expect(sorted[0]).not.toBe(cheapest);
  });

  it("preferredBuyOffer ignores out-of-stock affiliate offers and returns null when none qualify", () => {
    const onlyOos: Offer[] = [offer("pdhsports", 80), offer("padelmarket", 70, false)];
    expect(preferredBuyOffer(onlyOos, on)).toBeNull();
    expect(preferredBuyOffer([offer("pdhsports", 80)], on)).toBeNull();
  });
});

describe("offers linked next to the lowest price", () => {
  const registry = mk([{ id: "padel-market", status: "approved" }]);
  const on = { enabled: true, registry };
  const off = { enabled: false, registry };
  const direct = offer("pdhsports", 80);
  const partner = offer("padelmarket", 95);

  it("keeps the exact disclosure and the rel for each actual destination", () => {
    expect(AFFILIATE_DISCLOSURE_LINE).toBe(
      "RacketBrief may earn a commission at no extra cost. It doesn't affect rankings or specs.",
    );
    const prices = [direct, partner, offer("padelmarket", 70, false)];
    const links = summaryOffers(direct, prices, on);
    expect(links).toEqual([direct, partner]);
    expect(hasAffiliateLink(links, on)).toBe(true);
    expect(links.map((p) => outboundLink(p.url, p.retailerId, on).rel)).toEqual([
      "noopener noreferrer", "sponsored nofollow noopener",
    ]);
    expect(summaryOffers(direct, prices, off)).toEqual([direct]);
    expect(summaryOffers(direct, prices, { enabled: true, registry: mk() })).toEqual([direct]);
  });

  it("does not disclose an unlinked offer or duplicate a preferred lowest offer", () => {
    const prices = [direct, offer("padelmarket", 70, false), offer("padelmarket", null)];
    expect(hasAffiliateLink(prices, on)).toBe(true);
    expect(hasAffiliateLink(summaryOffers(direct, prices, on), on)).toBe(false);
    expect(summaryOffers(null, prices.slice(1), on)).toEqual([]);
    expect(summaryOffers(partner, [partner], on)).toEqual([partner]);
    const tied = offer("padelmarket", 80);
    expect(summaryOffers(direct, [direct, tied], on)).toEqual([direct, tied]);
  });

  it("compares ball packs by their unit prices, ignoring packs with no unit price", () => {
    const ball: Ball = JSON.parse(readFileSync("data/catalogue/balls.json", "utf8")).balls[0];
    const base = ball.prices[0];
    const cheap = { ...base, ...offer("pdhsports", 12), perBallGbp: 1 };
    const dear = { ...base, ...offer("padelmarket", 6), perBallGbp: 2 };
    ball.prices = [cheap, dear, { ...dear, priceGbp: 4, perBallGbp: null }, { ...dear, priceGbp: 5, perBallGbp: 2.5 }];
    expect(ballPriceOffers(ball, off)).toEqual([cheap]);
    expect(ballPriceOffers(ball, on)).toEqual([cheap, dear]);
  });

  it("keeps engine scores, order, picks and budget eligibility with a dearer preferred shop", () => {
    const rackets: Racket[] = JSON.parse(readFileSync("data/catalogue/rackets.json", "utf8")).rackets;
    const profile = { path: "first", budgetMax: 90 } as const;
    const target = recommend(rackets, profile).picks[0].racket;
    const base = bestPrice(target)!;
    target.prices = [{ ...base, ...direct }, { ...base, ...partner }];
    const ranks = () => rankAll(rackets, profile).map(({ racket, score }) => [racket.id, score]);
    const picks = () => recommend(rackets, profile).picks.map(({ racket, role }) => [racket.id, role]);
    const originalRanks = ranks();
    const originalPicks = picks();
    expect(originalRanks.some(([id]) => id === target.id)).toBe(true);
    for (const opts of [off, on]) {
      const links = summaryOffers(bestPrice(target), target.prices, opts);
      expect(links.map((p) => p.priceGbp)).toEqual(opts.enabled ? [80, 95] : [80]);
      sortPricesForDisplay(target.prices, opts);
      expect(bestPrice(target)?.priceGbp).toBe(80);
      expect(ranks()).toEqual(originalRanks);
      expect(picks()).toEqual(originalPicks);
    }
  });
});
