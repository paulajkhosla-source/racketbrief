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

export function affiliateEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.AFFILIATE_LINKS_ENABLED === "true";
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
