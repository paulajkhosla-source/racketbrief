// Which "I have Y, thinking of X" pages are worth listing in the sitemap. Every pair works as a page, but only a
// small, sensible set is indexed: model-year successors, then popular well-documented step-ups. Pure; no I/O.
import type { Racket } from "../../../engine/types";
import { bestPrice } from "../../../engine/engine";
import { upgradeCheck, upgradeSlug } from "../../../engine/upgrade";

export const MAX_UPGRADE_PAIRS = 300;
/** A pair needs at least this many of the six core specs known on both sides to be indexed. */
export const MIN_INDEXED_KNOWN = 4;

export interface UpgradePair {
  slug: string; // `${yId}-vs-${xId}`: Y is the racket you have, X the one you are thinking of
  y: Racket;
  x: Racket;
  kind: "successor" | "step_up";
}

const adult = (r: Racket) => r.audience !== "junior";

export function buildUpgradePairs(all: Racket[], max = MAX_UPGRADE_PAIRS): UpgradePair[] {
  const out: UpgradePair[] = [];
  const seen = new Set<string>();
  const push = (y: Racket, x: Racket, kind: UpgradePair["kind"]) => {
    if (out.length >= max || y.id === x.id) return false;
    const slug = upgradeSlug(y.id, x.id);
    if (seen.has(slug) || seen.has(upgradeSlug(x.id, y.id))) return false;
    if (upgradeCheck(y, x).knownCore < MIN_INDEXED_KNOWN) return false;
    seen.add(slug);
    out.push({ slug, y, x, kind });
    return true;
  };

  // 1. Same model, consecutive model years: the older one is Y, the newer X.
  const groups = new Map<string, Racket[]>();
  for (const r of all) {
    if (!adult(r) || r.year == null) continue;
    const k = `${r.brand}|${r.model.toLowerCase().trim()}|${r.audience}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(r);
  }
  const successors: [Racket, Racket][] = [];
  for (const g of [...groups.values()].sort((a, b) => a[0].id.localeCompare(b[0].id))) {
    const byYear = [...g].sort((a, b) => a.year! - b.year! || a.id.localeCompare(b.id));
    for (let i = 1; i < byYear.length; i++) if (byYear[i].year! > byYear[i - 1].year!) successors.push([byYear[i - 1], byYear[i]]);
  }
  // most popular models first (number of public sources listing the newer one), then id for a stable order
  successors.sort((p, q) => q[1].sources.length - p[1].sources.length || p[1].id.localeCompare(q[1].id));
  for (const [y, x] of successors) push(y, x, "successor");

  // 2. Popular step-ups: from a popular, in-stock model to the next dearer popular model within 40% on price.
  const price = (r: Racket) => bestPrice(r)!.priceGbp!;
  const pool = all
    .filter((r) => adult(r) && r.audience === "unisex" && bestPrice(r) != null && r.year != null)
    .filter((r) => upgradeCheck(r, r).knownCore >= 5 || (r.specs.shape.value && r.specs.balance.value && r.specs.core.value && weightKnown(r)))
    .sort((a, b) => b.sources.length - a.sources.length || a.id.localeCompare(b.id))
    .slice(0, 60);
  for (const y of pool) {
    const dearer = pool
      .filter((x) => x.id !== y.id && x.brand !== y.brand && price(x) > price(y) * 1.1 && price(x) <= price(y) * 1.4)
      .sort((a, b) => price(a) - price(b) || a.id.localeCompare(b.id));
    let n = 0;
    for (const x of dearer) { if (n >= 2) break; if (push(y, x, "step_up")) n++; }
  }
  return out;
}

const weightKnown = (r: Racket) => r.specs.weightMin.value != null || r.specs.weightMax.value != null;

/** Parse `${yId}-vs-${xId}`. Racket ids never contain "-vs-", so a second occurrence means a malformed slug. */
export function parseUpgradeSlug(slug: string): [string, string] | null {
  const i = slug.indexOf("-vs-");
  if (i < 1 || slug.indexOf("-vs-", i + 1) !== -1) return null;
  const y = slug.slice(0, i), x = slug.slice(i + 4);
  return x ? [y, x] : null;
}
