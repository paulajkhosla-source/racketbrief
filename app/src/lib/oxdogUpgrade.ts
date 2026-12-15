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
  const destination = remaining ? `/rackets/${remaining.id}` : "/upgrade";
  // Both orderings of the pair were live pages before the refresh.
  return [
    { source: `/upgrade/${OXDOG_UPGRADE_SLUG}`, destination, statusCode: 301 },
    { source: `/upgrade/${toId}-vs-${fromId}`, destination, statusCode: 301 },
  ];
}

// Everything Padel relabelled the Oxdog 2026 range as 2027 on 14 Dec 2026, so the IDs changed.
// Matched by title (the same model name with the year changed). Old page -> successor page.
export const OXDOG_2026_SUCCESSORS: Record<string, string> = {
  "oxdog-hyper-pro-2-0-2026": "oxdog-hyper-pro-2-0-2027-2",
  "oxdog-hyper-pro-2-0-2026-2": "oxdog-hyper-pro-2-0-2027",
  "oxdog-hyper-tour-x-2-0-2026": "oxdog-hyper-tour-x-2-0-2027",
  "oxdog-pure-pro-2-0-2026": "oxdog-pure-pro-2027",
  "oxdog-pure-tour-x-2026": "oxdog-pure-tour-x-2027",
  "oxdog-ultimate-nxt-gen-2026": "oxdog-ultimate-nxt-gen-2027",
  "oxdog-ultimate-pro-2026": "oxdog-ultimate-pro-2027-2",
  "oxdog-ultimate-pro-2026-2": "oxdog-ultimate-pro-2027",
  "oxdog-ultimate-pro-light-2026": "oxdog-ultimate-pro-light-2027",
  "oxdog-ultimate-pro-smash-2026": "oxdog-ultimate-pro-smash-2027",
  "oxdog-ultimate-tour-x-2026": "oxdog-ultimate-tour-x-2027",
};

// Permanent redirects for the old racket pages, only while the old ID is gone and the new one exists.
export function oxdogRacketRedirects(catalogue: { rackets: { id: string }[]; sample?: boolean }) {
  if (catalogue.sample) return [];
  const ids = new Set(catalogue.rackets.map((r) => r.id));
  return Object.entries(OXDOG_2026_SUCCESSORS)
    .filter(([from, to]) => !ids.has(from) && ids.has(to))
    .map(([from, to]) => ({ source: `/rackets/${from}`, destination: `/rackets/${to}`, statusCode: 301 }));
}
