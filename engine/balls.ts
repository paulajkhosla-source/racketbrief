// Padel ball data contract and scoring. Pure: no fs, no randomness, no LLM.
// Every spec carries provenance (see Sourced). Scores come only from stated data; when nothing usable is stated the
// score is null and the UI says "Not enough data". Nothing here estimates a missing value.
import type { Sourced, PriceSnapshot } from "./types";

export type BallType = "pressurised" | "pressureless";
export type SpeedTier = "slow" | "medium" | "fast";

export interface BallPrice extends PriceSnapshot {
  pack: string | null;          // the shop's option name, e.g. "Dozen (4 Tubes)"
  cans: number | null;          // cans in this option, as the listing states it
  ballsPerCan: number | null;
  balls: number | null;         // total balls in this option
  perCanGbp: number | null;
  perBallGbp: number | null;
  packNote?: string | null;     // why the pack size is unknown, when it is
}

export interface DurabilityClaim {
  text: string;                 // the source's own words
  source: string;
  url: string;
  checked: string;
  confidence: "published" | "retailer";
}

export interface LabResult {
  testId: string;
  publisher: string;
  lab: string;
  url: string;
  tableUrl?: string | null;
  published: string;
  accessed: string;
  testedAs: string;
  caveat?: string | null;
  method?: string | null;
  overall: number;              // 1-10 durability grade (change after 666 strikes)
  endurance: number;            // 1-10 change in weight + compression
  bounceCm: number;             // drop from 254 cm, new
  courtPaceRate: number;        // court speed, new (higher = faster)
  slowerAfterPct: number;       // court speed change after 666 strikes
  softerPct: number;            // compression change after 666 strikes
  courtSpeedNew: "slow" | "medium" | "fast" | "very fast";
}

export interface Ball {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  titleSeen: string[];
  imageUrl: string | null;
  specs: {
    type: Sourced<BallType>;
    pressure: Sourced<string>;
    rebound: Sourced<string>;
    speedCategory: Sourced<SpeedTier>;   // raw keeps the brand's/shop's words
    speedRating: Sourced<number>;        // brand's own 1-10 rating, where published
    durabilityRating: Sourced<number>;   // brand's own 1-10 rating, where published
    controlRating: Sourced<number>;
    approvals: Sourced<string[]>;
    felt: Sourced<string>;
    composition: Sourced<string>;
    core: Sourced<string>;
    altitude: Sourced<"high" | "low" | "high and low">;
    conditions: Sourced<string>;
    ballsPerCan: Sourced<number>;
  };
  durabilityClaims: DurabilityClaim[];
  lab: LabResult[];
  prices: BallPrice[];
  sources: string[];
}

export type ScoreConfidence = "independent" | "brand" | "retailer";

export interface BallScore {
  value: number | null;         // speed: 1 slow, 2 medium, 3 fast. longevity: 0-10 grade. null = not enough data
  label: string;
  basis: string;                // plain-English source of the number
  confidence: ScoreConfidence | null;
  url: string | null;
  note?: string;                // e.g. brand says fast, lab measured slow
}

export const TIER_VALUE: Record<SpeedTier, number> = { slow: 1, medium: 2, fast: 3 };
export const TIER_LABEL: Record<SpeedTier, string> = { slow: "Slow / control", medium: "Medium", fast: "Fast" };
export const NOT_ENOUGH = "Not enough data";

const LAB_TIER: Record<LabResult["courtSpeedNew"], SpeedTier> = { slow: "slow", medium: "medium", fast: "fast", "very fast": "fast" };

export function ratingTier(n: number): SpeedTier {
  return n >= 8 ? "fast" : n >= 5 ? "medium" : "slow";
}

/** Templated shop labels such as Everything Padel's "Fast/Medium/Slow Padel Ball". Shown on the page, never scored. */
export const TEMPLATE_SHOP_SPEED = /^(fast|medium[- ]speed|slow)\s+padel ball\b/i;

export function isTemplateShopSpeed(s: { value: unknown; raw?: string | null; confidence?: string | null }): boolean {
  if (!s.value || s.confidence === "published") return false;
  return TEMPLATE_SHOP_SPEED.test((s.raw ?? "").trim());
}

/** What the brand or a shop (non-template wording only) says about speed, before any lab data. */
export function statedSpeed(b: Ball): { tier: SpeedTier; basis: string; confidence: ScoreConfidence; url: string | null } | null {
  const r = b.specs.speedRating;
  if (r.value != null) return { tier: ratingTier(r.value), basis: `${b.brand} rates speed ${r.value}/10 on its own product page`, confidence: "brand", url: r.url };
  const c = b.specs.speedCategory;
  if (c.value && !isTemplateShopSpeed(c)) {
    const who = c.confidence === "published" ? `${b.brand}'s own page` : `UK shop listing (${c.source})`;
    return { tier: c.value, basis: `${who} says: "${(c.raw ?? "").slice(0, 90)}"`, confidence: c.confidence === "published" ? "brand" : "retailer", url: c.url };
  }
  return null;
}

/** Speed tier. Independent lab first, then the brand's own rating or words, then a shop's own (non-template) wording. */
export function speedScore(b: Ball): BallScore {
  const lab = b.lab[0];
  const stated = statedSpeed(b);
  if (lab) {
    const tier = LAB_TIER[lab.courtSpeedNew];
    const note = stated && stated.tier !== tier ? `Brand or shop wording says ${TIER_LABEL[stated.tier].toLowerCase()}; the lab measured ${lab.courtSpeedNew}.` : undefined;
    return {
      value: TIER_VALUE[tier],
      label: TIER_LABEL[tier],
      basis: `Lab-measured court pace rate ${lab.courtPaceRate}, rated "${lab.courtSpeedNew}" (${lab.publisher}, ${lab.published.slice(0, 7)}, tested as ${lab.testedAs})`,
      confidence: "independent",
      url: lab.url,
      ...(note ? { note } : {}),
    };
  }
  if (stated) return { value: TIER_VALUE[stated.tier], label: TIER_LABEL[stated.tier], basis: stated.basis, confidence: stated.confidence, url: stated.url };
  const c = b.specs.speedCategory;
  if (isTemplateShopSpeed(c)) {
    return {
      value: null,
      label: NOT_ENOUGH,
      basis: `A UK shop (${c.source}) lists this as "${(c.raw ?? "").slice(0, 90)}", but that is a low-confidence template label and is not used for the score.`,
      confidence: null,
      url: null,
    };
  }
  return { value: null, label: NOT_ENOUGH, basis: "No lab measurement, brand rating or usable wording states this ball's speed.", confidence: null, url: null };
}

/** Longevity grade 0-10. Independent lab grade first, else the brand's own durability rating. Marketing claims alone do not score. */
export function longevityScore(b: Ball): BallScore {
  const lab = b.lab[0];
  if (lab) {
    return {
      value: lab.overall,
      label: `${lab.overall.toFixed(1)}/10`,
      basis: `Independent lab grade for change after 666 court strikes: ${lab.softerPct}% softer, court speed ${lab.slowerAfterPct}% (${lab.publisher}, ${lab.published.slice(0, 7)}, tested as ${lab.testedAs})`,
      confidence: "independent",
      url: lab.url,
    };
  }
  const d = b.specs.durabilityRating;
  if (d.value != null) return { value: d.value, label: `${d.value}/10`, basis: `${b.brand}'s own durability rating (not independently tested)`, confidence: "brand", url: d.url };
  const n = b.durabilityClaims.length;
  return {
    value: null,
    label: NOT_ENOUGH,
    basis: n ? `${n} durability claim${n === 1 ? "" : "s"} from brand or shop copy, but no measurement or rating.` : "No durability claim, rating or test found.",
    confidence: null,
    url: null,
  };
}

/** Lowest in-stock UK price per ball (GBP listings with a stated pack size only). */
export function bestPerBall(b: Ball): BallPrice | null {
  const ok = b.prices.filter((p) => p.priceGbp != null && p.inStock && p.perBallGbp != null);
  if (!ok.length) return null;
  return ok.reduce((a, p) => (p.perBallGbp! < a.perBallGbp! || (p.perBallGbp === a.perBallGbp && p.priceGbp! < a.priceGbp!) ? p : a));
}

/** Lowest in-stock UK price per can (GBP listings with a stated number of cans). */
export function bestPerCan(b: Ball): BallPrice | null {
  const ok = b.prices.filter((p) => p.priceGbp != null && p.inStock && p.perCanGbp != null);
  if (!ok.length) return null;
  return ok.reduce((a, p) => (p.perCanGbp! < a.perCanGbp! ? p : a));
}

export function ukInStock(b: Ball): boolean {
  return b.prices.some((p) => p.priceGbp != null && p.inStock);
}

export function ballName(b: Pick<Ball, "brand" | "model">): string {
  return `${b.brand} ${b.model}`;
}

export type BallSort = "speed" | "longevity" | "price" | "name";

/** Deterministic sort. Unknown values always go last, never mixed in as zero. */
export function sortBalls(balls: Ball[], by: BallSort): Ball[] {
  const key = (b: Ball): number | null => {
    if (by === "speed") { const s = speedScore(b); return s.value == null ? null : -(s.value * 100 + (b.lab[0]?.courtPaceRate ?? 0) + (b.specs.speedRating.value ?? 0)); }
    if (by === "longevity") { const s = longevityScore(b); return s.value == null ? null : -((s.confidence === "independent" ? 100 : 0) + s.value); }
    if (by === "price") return bestPerBall(b)?.perBallGbp ?? null;
    return 0;
  };
  return [...balls].sort((a, b) => {
    const ka = key(a), kb = key(b);
    if (ka == null && kb != null) return 1;
    if (kb == null && ka != null) return -1;
    if (ka != null && kb != null && ka !== kb) return ka - kb;
    return ballName(a).localeCompare(ballName(b));
  });
}

export interface BallGuide {
  slug: string;
  path: string;
  title: string;
  h1: string;
  description: string;
  intro: string;
  basis: string;
  ranked: Ball[];               // scored and ranked
  alsoListed: Ball[];           // shown below, clearly unranked (e.g. brand rating only)
}

export function buildBallGuides(balls: Ball[]): BallGuide[] {
  const inUk = balls.filter(ukInStock);
  const fast = sortBalls(inUk.filter((b) => speedScore(b).value === 3), "speed");
  const labTested = sortBalls(inUk.filter((b) => longevityScore(b).confidence === "independent"), "longevity");
  const brandRated = sortBalls(inUk.filter((b) => longevityScore(b).confidence === "brand"), "longevity");
  const cheap = sortBalls(inUk.filter((b) => bestPerBall(b) != null), "price").slice(0, 15);
  return [
    {
      slug: "fast-padel-balls", path: "/balls/best/fast-padel-balls", title: "Fast Padel Balls in UK Stock",
      h1: "Fast padel balls (UK)",
      description: `${fast.length} padel balls rated fast by a lab or the brand, with the basis for each and the lowest UK price per ball.`,
      intro: `${fast.length} balls in UK stock are rated fast. Lab-measured balls come first, then the brand's own rating or words. Template shop labels such as "Fast Padel Ball" are shown on each ball's page but are not scored.`,
      basis: "Speed comes only from stated data: an independent lab measurement, the brand's own rating or words, or a shop's own (non-template) wording. Template shop labels are shown but not scored. Each row shows which.",
      ranked: fast, alsoListed: [],
    },
    {
      slug: "long-lasting-padel-balls", path: "/balls/best/long-lasting-padel-balls", title: "Longest-Lasting Padel Balls: Lab-Tested",
      h1: "Long-lasting padel balls (UK)",
      description: `Padel balls ranked by an independent FIP-accredited lab durability test, plus brand durability ratings, with UK prices per ball.`,
      intro: `${labTested.length} balls in UK stock have an independent durability test, ranked here by the lab grade. ${brandRated.length} more have only the brand's own durability rating and are listed separately, unranked against the lab results.`,
      basis: "Ranked only on measured change after 666 court strikes (Testfakta, IBV lab, Aug 2023). Marketing claims such as 'long-lasting' are shown on each ball's page but never scored.",
      ranked: labTested, alsoListed: brandRated,
    },
    {
      slug: "cheapest-padel-balls", path: "/balls/best/cheapest-padel-balls", title: "Cheapest Padel Balls per Ball (UK)",
      h1: "Cheapest padel balls per ball (UK)",
      description: `The ${cheap.length} lowest UK in-stock prices per ball, worked out from each listing's stated pack size, with links to the shop.`,
      intro: `The ${cheap.length} cheapest balls per ball in UK stock. Bulk boxes are usually cheapest per ball, so the pack size is shown for each.`,
      basis: "Price per ball = listing price divided by the balls the listing states. Listings that don't state a pack size are left out of this sum.",
      ranked: cheap, alsoListed: [],
    },
  ];
}
