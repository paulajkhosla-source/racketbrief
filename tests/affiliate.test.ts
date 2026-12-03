import { describe, it, expect } from "vitest";
import {
  outboundLink,
  affiliateEnabled,
  hasAffiliateLink,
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

  it("marks every programme as pending", () => {
    expect(programmes.length).toBeGreaterThan(0);
    for (const p of programmes) expect(p.status, p.id).toBe("pending");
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
