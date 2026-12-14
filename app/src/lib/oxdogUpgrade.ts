const fromId = "oxdog-ultimate-pro-light-2026";
const toId = "oxdog-ultimate-pro-light-2027";
export const OXDOG_UPGRADE_SLUG = `${fromId}-vs-${toId}`;

// The page resolves by ID, independently of stock and the capped sitemap list.
export function oxdogUpgradeRedirects(catalogue: { rackets: { id: string }[]; sample?: boolean }) {
  if (catalogue.sample) return [];
  const from = catalogue.rackets.find((r) => r.id === fromId);
  const to = catalogue.rackets.find((r) => r.id === toId);
  if (from && to) return [];

  const remaining = from ?? to;
  return [{
    source: `/upgrade/${OXDOG_UPGRADE_SLUG}`,
    destination: remaining ? `/rackets/${remaining.id}` : "/upgrade",
    statusCode: 301,
  }];
}
