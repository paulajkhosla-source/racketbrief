import registry from "../../../data/affiliates.json";

export type AffiliateStatus = "pending" | "approved" | "declined";

export interface AffiliateProgramme {
  id: string;
  network: string;
  name: string;
  advertiserId: string;
  status: string;
  retailerIds: string[];
  domains: string[];
  template: string | null;
  cj_pid?: string;
}

export interface AffiliateRegistry {
  networks: {
    awin: { publisherId: string };
    cj: { cid: string };
    impact: { accountId: string; propertyId: string };
  };
  programmes: AffiliateProgramme[];
}

export const AFFILIATE_REL = "sponsored nofollow noopener";
export const PLAIN_REL = "noopener noreferrer";

export const AFFILIATE_DISCLOSURE_LINE =
  "RacketBrief may earn a commission at no extra cost. It doesn't affect rankings or specs.";

export function affiliateEnabled(env?: Record<string, string | undefined>): boolean {
  // Next inlines the direct property access in client components at build time.
  return (env ? env.AFFILIATE_LINKS_ENABLED : process.env.AFFILIATE_LINKS_ENABLED) === "true";
}

export interface OutboundLink {
  href: string;
  rel: string;
  affiliate: boolean;
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function findProgramme(
  reg: AffiliateRegistry,
  retailerId: string | undefined,
  url: string,
): AffiliateProgramme | null {
  if (retailerId) {
    const byId = reg.programmes.find((p) => p.retailerIds.includes(retailerId));
    if (byId) return byId;
  }
  const host = hostOf(url);
  if (!host) return null;
  return (
    reg.programmes.find((p) => p.domains.some((d) => host === d || host.endsWith(`.${d}`))) ?? null
  );
}

function hasTemplate(template: string | null | undefined): template is string {
  return typeof template === "string" && template.trim().length > 0;
}

/** Turns a retailer offer URL into an outbound href. Plain URL unless the flag is on, the programme is approved, and a template exists. */
export function outboundLink(
  url: string,
  retailerId?: string,
  opts: { enabled?: boolean; registry?: AffiliateRegistry } = {},
): OutboundLink {
  const plain: OutboundLink = { href: url, rel: PLAIN_REL, affiliate: false };
  const enabled = opts.enabled ?? affiliateEnabled();
  if (!enabled) return plain;
  const reg = opts.registry ?? (registry as AffiliateRegistry);
  const programme = findProgramme(reg, retailerId, url);
  if (!programme || programme.status !== "approved" || !hasTemplate(programme.template)) {
    return plain;
  }
  const href = programme.template
    .replaceAll("{mid}", programme.advertiserId)
    .replaceAll("{encoded_url}", encodeURIComponent(url))
    .replaceAll("{cj_pid}", programme.cj_pid ?? "");
  return { href, rel: AFFILIATE_REL, affiliate: true };
}

/** True when at least one offer would render as an affiliate link. Used to show the disclosure line. */
export function hasAffiliateLink(
  offers: Array<{ url: string; retailerId?: string }>,
  opts: { enabled?: boolean; registry?: AffiliateRegistry } = {},
): boolean {
  return offers.some((o) => outboundLink(o.url, o.retailerId, opts).affiliate);
}

export const affiliateRegistry = registry as AffiliateRegistry;

export type OfferLike = {
  url: string;
  retailerId?: string;
  priceGbp?: number | null;
  inStock?: boolean;
};

export type AffiliateOpts = {
  enabled?: boolean;
  registry?: AffiliateRegistry;
};

export type SortPricesOpts<T> = AffiliateOpts & {
  priceOf?: (offer: T) => number | null | undefined;
};

export type PreferredBuyOpts<T> = SortPricesOpts<T> & {
  eligible?: (offer: T) => boolean;
};

function isEnabled(opts?: AffiliateOpts): boolean {
  return opts?.enabled ?? affiliateEnabled();
}

function defaultPriceOf<T extends OfferLike>(offer: T): number | null {
  return offer.priceGbp ?? null;
}

/** True when this offer would actually render as an affiliate link (flag, approved status, and template). */
export function isAffiliateOffer<T extends OfferLike>(offer: T, opts: AffiliateOpts = {}): boolean {
  return outboundLink(offer.url, offer.retailerId, opts).affiliate;
}

/**
 * Presentation order for a retailer price list.
 * With the flag off, returns the same array reference in the original order.
 * With the flag on, affiliate offers come first, then the rest; each group is
 * sorted by price ascending. Missing prices go last within a group. Ties keep
 * their original relative order.
 */
export function sortPricesForDisplay<T extends OfferLike>(
  prices: readonly T[],
  opts: SortPricesOpts<T> = {},
): T[] {
  if (!isEnabled(opts)) return prices as T[];
  const priceOf = opts.priceOf ?? defaultPriceOf;
  return prices
    .map((offer, index) => ({ offer, index }))
    .sort((a, b) => {
      const aAff = isAffiliateOffer(a.offer, opts) ? 0 : 1;
      const bAff = isAffiliateOffer(b.offer, opts) ? 0 : 1;
      if (aAff !== bAff) return aAff - bAff;
      const aPrice = priceOf(a.offer);
      const bPrice = priceOf(b.offer);
      const aNum = aPrice == null ? Number.POSITIVE_INFINITY : aPrice;
      const bNum = bPrice == null ? Number.POSITIVE_INFINITY : bPrice;
      if (aNum !== bNum) return aNum - bNum;
      return a.index - b.index;
    })
    .map(({ offer }) => offer);
}

function defaultBuyEligible<T extends OfferLike>(offer: T): boolean {
  return offer.priceGbp != null && offer.inStock === true;
}

/**
 * The cheapest in-stock offer that would render as an affiliate link, or null.
 * Use for a primary buy button only. Headline / "from £X" prices must still
 * come from the true cheapest offer (engine bestPrice / bestPerBall).
 * Returns null when the flag is off, so callers can fall back unchanged.
 */
export function preferredBuyOffer<T extends OfferLike>(
  prices: readonly T[],
  opts: PreferredBuyOpts<T> = {},
): T | null {
  if (!isEnabled(opts)) return null;
  const eligible = opts.eligible ?? defaultBuyEligible;
  const priceOf = opts.priceOf ?? defaultPriceOf;
  const candidates = prices
    .map((offer, index) => ({ offer, index }))
    .filter(({ offer }) => eligible(offer) && isAffiliateOffer(offer, opts));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const aPrice = priceOf(a.offer) ?? Number.POSITIVE_INFINITY;
    const bPrice = priceOf(b.offer) ?? Number.POSITIVE_INFINITY;
    if (aPrice !== bPrice) return aPrice - bPrice;
    return a.index - b.index;
  });
  return candidates[0].offer;
}

/** The engine's lowest price first, then the primary buy offer if it differs. */
export function summaryOffers<T extends OfferLike>(
  lowest: T | null,
  prices: readonly T[],
  opts: PreferredBuyOpts<T> = {},
): T[] {
  if (!lowest) return [];
  const preferred = preferredBuyOffer(prices, opts);
  return preferred && preferred !== lowest ? [lowest, preferred] : [lowest];
}
