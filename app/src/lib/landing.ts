// Static SEO landing pages and curated comparison pairs, built purely from the catalogue.
// Nothing here guesses a spec: a racket joins a page only when the field the page is about is published.
// Imports are relative so vitest can load this file; the app wraps it in lib/seo.ts with the loaded catalogue.
import type { Racket, Shape } from "../../../engine/types";
import { bestPrice, rankAll, type Profile } from "../../../engine/engine";
import { feel, weightMid } from "../../../engine/feel";

export const MIN_LANDING_RACKETS = 8; // thin pages are skipped
export const MAX_COMPARE_PAIRS = 50;

export type LandingKind = "level" | "audience" | "budget" | "shape" | "feel" | "year" | "brand";

export interface RankedRacket {
  racket: Racket;
  score: number;
  price: number; // best UK in-stock GBP price
}

export interface LandingPage {
  slug: string;
  kind: LandingKind;
  group: string;      // hub heading
  path: string;       // /best/slug or /brands/slug
  navLabel: string;   // short label for chips and hub links
  h1: string;
  metaTitle: string;
  description: string;
  intro: string[];
  basis: string;      // how the ranking was produced
  total: number;
  ranked: RankedRacket[]; // every eligible racket, best first
  brandCount: number;
  priceFrom: number;
  priceTo: number;
  seeAllHref: string;
}

interface Def {
  slug: string;
  kind: Exclude<LandingKind, "brand">;
  group: string;
  navLabel: string;
  h1: string;
  metaTitle: string;
  noun: string; // used in description, e.g. "beginner padel rackets"
  intro: string;
  basis: string;
  profile: Profile;
  keep: (r: Racket) => boolean;
  seeAll: string;
  min?: number;
}

const GBP = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? `£${Math.round(n)}` : `£${n.toFixed(2)}`);
const adult = (r: Racket) => r.audience === "unisex";
const inBand = (lo: number, hi: number) => (r: Racket) => {
  const p = bestPrice(r)?.priceGbp;
  return adult(r) && p != null && p >= lo && p < hi;
};
const UPGRADE: Profile = { path: "upgrade", level: "intermediate", priority: "allround", audience: "adult" };
const RULES_BASIS = "Ranked by RacketBrief's open rules (the same engine as the finder) for the profile above. Rackets with unpublished specs are penalised, not guessed. No brand or shop pays for placement.";

const DEFS: Def[] = [
  // by level (only rackets with a published intended level)
  {
    slug: "best-padel-rackets-for-beginners", kind: "level", group: "By player level", navLabel: "Beginners",
    h1: "Best padel rackets for beginners (UK)", metaTitle: "Best Padel Rackets for Beginners (UK, in stock)", noun: "beginner padel rackets",
    intro: "Beginner rackets tend to be round or teardrop, with a soft, forgiving feel and a low balance. Only rackets with a published beginner level are listed, and diamond shapes and pro-level frames are always excluded for beginners.",
    basis: "Ranked for a first-time buyer: control, comfort and easy handling count most. " + RULES_BASIS,
    profile: { path: "first", level: "beginner", audience: "adult" }, keep: (r) => adult(r) && r.specs.level.value === "beginner", seeAll: "/rackets?level=beginner&ukStock=1",
  },
  {
    slug: "best-padel-rackets-for-intermediate-players", kind: "level", group: "By player level", navLabel: "Intermediate",
    h1: "Best padel rackets for intermediate players (UK)", metaTitle: "Best Padel Rackets for Intermediate Players (UK)", noun: "intermediate padel rackets",
    intro: "Intermediate players usually want a balanced all-rounder: enough power to finish points without giving up control. Only rackets with a published intermediate level are listed.",
    basis: "Ranked for an all-round improver. " + RULES_BASIS,
    profile: { ...UPGRADE, level: "intermediate" }, keep: (r) => adult(r) && r.specs.level.value === "intermediate", seeAll: "/rackets?level=intermediate&ukStock=1",
  },
  {
    slug: "best-padel-rackets-for-advanced-players", kind: "level", group: "By player level", navLabel: "Advanced",
    h1: "Best padel rackets for advanced players (UK)", metaTitle: "Best Padel Rackets for Advanced Players (UK)", noun: "advanced and pro-level padel rackets",
    intro: "Advanced frames are usually firmer, often head-heavy and often diamond-shaped, and they reward a clean strike. Rackets published as advanced or pro level are listed.",
    basis: "Ranked for a frequent, advanced player. " + RULES_BASIS,
    profile: { ...UPGRADE, level: "advanced", frequency: "often" }, keep: (r) => adult(r) && (r.specs.level.value === "advanced" || r.specs.level.value === "pro"), seeAll: "/rackets?level=advanced&ukStock=1",
  },
  // audience
  {
    slug: "best-womens-padel-rackets", kind: "audience", group: "By player level", navLabel: "Women's",
    h1: "Best women's padel rackets (UK)", metaTitle: "Best Women's Padel Rackets (UK, in stock)", noun: "women's padel rackets",
    intro: "These are rackets the brand labels as women's models, often lighter. Plenty of women play unisex frames too, so treat the label as a starting point, not a rule.",
    basis: "Ranked for an all-round player among women's-labelled models. " + RULES_BASIS,
    profile: { ...UPGRADE, audience: "women" }, keep: (r) => r.audience === "women", seeAll: "/rackets?audience=women&ukStock=1",
  },
  {
    slug: "best-junior-padel-rackets", kind: "audience", group: "By player level", navLabel: "Junior",
    h1: "Best junior padel rackets (UK)", metaTitle: "Best Junior Padel Rackets (UK, in stock)", noun: "junior padel rackets",
    intro: "Junior rackets are shorter or lighter models the brand labels for children. Check the age guidance on the retailer page before buying.",
    basis: "Ranked among junior-labelled models. " + RULES_BASIS,
    profile: { ...UPGRADE, audience: "junior" }, keep: (r) => r.audience === "junior", seeAll: "/rackets?audience=junior&ukStock=1",
  },
  // by budget (best UK in-stock price; adult unisex)
  {
    slug: "best-padel-rackets-under-50", kind: "budget", group: "By budget", navLabel: "Under £50",
    h1: "Best padel rackets under £50 (UK)", metaTitle: "Best Padel Rackets Under £50 (UK Prices)", noun: "padel rackets under £50",
    intro: "Every racket here has a UK in-stock price under £50 today. Cheap rackets are usually older models or fibreglass faces: fine for trying the sport, with less power and a shorter life.",
    basis: "Best in-stock UK price below £50. " + RULES_BASIS,
    profile: { ...UPGRADE, budgetMax: 50 }, keep: inBand(0, 50), seeAll: "/rackets?pMax=50&ukStock=1", min: 8,
  },
  {
    slug: "best-padel-rackets-under-100", kind: "budget", group: "By budget", navLabel: "Under £100",
    h1: "Best padel rackets under £100 (UK)", metaTitle: "Best Padel Rackets Under £100 (UK Prices)", noun: "padel rackets under £100",
    intro: "Every racket here has a UK in-stock price under £100 today. This is where most first rackets are bought.",
    basis: "Best in-stock UK price below £100. " + RULES_BASIS,
    profile: { ...UPGRADE, budgetMax: 100 }, keep: inBand(0, 100), seeAll: "/rackets?pMax=100&ukStock=1",
  },
  {
    slug: "best-padel-rackets-100-to-200", kind: "budget", group: "By budget", navLabel: "£100 to £200",
    h1: "Best padel rackets from £100 to £200 (UK)", metaTitle: "Best Padel Rackets £100 to £200 (UK Prices)", noun: "padel rackets from £100 to £200",
    intro: "Every racket here has a best UK in-stock price from £100 up to (but not including) £200 today. This band covers most regular club players' rackets.",
    basis: "Best in-stock UK price from £100 to under £200. " + RULES_BASIS,
    profile: { ...UPGRADE, budgetMax: 199.99 }, keep: inBand(100, 200), seeAll: "/rackets?pMin=100&pMax=200&ukStock=1",
  },
  {
    slug: "best-padel-rackets-over-200", kind: "budget", group: "By budget", navLabel: "£200 and over",
    h1: "Best padel rackets over £200 (UK)", metaTitle: "Best Padel Rackets Over £200 (UK Prices)", noun: "padel rackets at £200 and over",
    intro: "Every racket here has a best UK in-stock price of £200 or more today: current-season flagship and pro models, mostly carbon.",
    basis: "Best in-stock UK price of £200 or more. " + RULES_BASIS,
    profile: { ...UPGRADE, level: "advanced" }, keep: inBand(200, Infinity), seeAll: "/rackets?pMin=200&ukStock=1",
  },
  // by shape
  ...(["round", "teardrop", "diamond", "hybrid"] as Shape[]).map<Def>((shape) => {
    const word = { round: "Round", teardrop: "Teardrop", diamond: "Diamond", hybrid: "Hybrid" }[shape];
    const blurb: Record<Shape, string> = {
      round: "Round rackets have the biggest, most central sweet spot and a low balance, so mishits are forgiven and control is high. They give up some power on smashes.",
      teardrop: "Teardrop rackets sit between round and diamond: a balance of control and power that most regular players settle on.",
      diamond: "Diamond rackets put the weight up high for the most power on smashes. The sweet spot is smaller and higher, so they punish off-centre hits.",
      hybrid: "Hybrid rackets blend two shapes, typically between teardrop and round or diamond, so the feel varies by model.",
    };
    return {
      slug: `best-${shape}-padel-rackets`, kind: "shape", group: "By shape and feel", navLabel: `${word} shape`,
      h1: `Best ${shape} padel rackets (UK)`, metaTitle: `Best ${word} Padel Rackets (UK, in stock)`, noun: `${shape}-shaped padel rackets`,
      intro: `${blurb[shape]} Only rackets with a published ${shape} shape are listed.`,
      basis: "Ranked for an all-round intermediate player. " + RULES_BASIS,
      profile: UPGRADE, keep: (r) => adult(r) && r.specs.shape.value === shape, seeAll: `/rackets?shape=${shape}&ukStock=1`,
    };
  }),
  // by feel
  {
    slug: "best-padel-rackets-for-sore-arms", kind: "feel", group: "By shape and feel", navLabel: "Soft, for sore arms",
    h1: "Best padel rackets for a sore arm or elbow (UK)", metaTitle: "Best Padel Rackets for Sore Arms and Elbows (UK)", noun: "soft, arm-friendly padel rackets",
    intro: "Rackets with a soft or medium touch (from published core and face materials, or a stated feel), without high balance. Firm rackets and any racket whose touch we can't work out are excluded. This is a spec filter, not medical advice.",
    basis: "Ranked for a player with arm trouble: comfort counts most. " + RULES_BASIS,
    profile: { ...UPGRADE, arm: "often" }, keep: adult, seeAll: "/rackets?touch=soft&ukStock=1",
  },
  {
    slug: "best-padel-rackets-for-power", kind: "feel", group: "By shape and feel", navLabel: "Power",
    h1: "Best padel rackets for power (UK)", metaTitle: "Best Padel Rackets for Power (UK, in stock)", noun: "power-focused padel rackets",
    intro: "Power comes mostly from diamond or hybrid shapes, higher balance and firmer cores. Those same traits cost control and arm comfort, which is shown in each row's published specs.",
    basis: "Ranked for a player who wants power first. " + RULES_BASIS,
    profile: { ...UPGRADE, priority: "power" }, keep: adult, seeAll: "/rackets?shape=diamond&ukStock=1",
  },
  {
    slug: "best-padel-rackets-for-control", kind: "feel", group: "By shape and feel", navLabel: "Control",
    h1: "Best padel rackets for control (UK)", metaTitle: "Best Padel Rackets for Control (UK, in stock)", noun: "control-focused padel rackets",
    intro: "Control comes mostly from round or teardrop shapes and a low or even balance, which put the sweet spot in the middle of the face.",
    basis: "Ranked for a player who wants control first. " + RULES_BASIS,
    profile: { ...UPGRADE, priority: "control" }, keep: adult, seeAll: "/rackets?shape=round&ukStock=1",
  },
  {
    slug: "best-padel-rackets-for-spin", kind: "feel", group: "By shape and feel", navLabel: "Spin",
    h1: "Best padel rackets for spin (UK)", metaTitle: "Best Padel Rackets for Spin (UK, in stock)", noun: "spin-friendly padel rackets",
    intro: "A rougher face (3D texture or sand grit) grips the ball more, which helps with spin and slices. Surface finish is read from the published product description.",
    basis: "Ranked for a player who wants spin: grip and surface bite count extra. " + RULES_BASIS,
    profile: { ...UPGRADE, spin: true }, keep: (r) => adult(r) && (r.specs.surface.value === "rough_3d" || r.specs.surface.value === "rough_sand"), seeAll: "/rackets?surface=rough_3d&ukStock=1",
  },
  {
    slug: "best-lightweight-padel-rackets", kind: "feel", group: "By shape and feel", navLabel: "Lightweight",
    h1: "Best lightweight padel rackets (UK)", metaTitle: "Best Lightweight Padel Rackets (UK, in stock)", noun: "lightweight padel rackets (360g or under)",
    intro: "Rackets with a published weight of 360g or under (midpoint of the stated range). Lighter frames are quicker at the net and easier on the arm, with less weight behind each shot.",
    basis: "Ranked for a player who wants a light, quick racket. " + RULES_BASIS,
    profile: { ...UPGRADE, weightPref: "light" }, keep: (r) => { const w = weightMid(r); return adult(r) && w != null && w <= 360; }, seeAll: "/rackets?wMax=360&ukStock=1",
  },
  // by year
  ...([2026, 2027] as const).map<Def>((year) => ({
    slug: `${year}-padel-rackets-in-stock-uk`, kind: "year", group: "New models", navLabel: `${year} models`,
    h1: `${year} padel rackets in stock in the UK`, metaTitle: `${year} Padel Rackets in Stock in the UK`, noun: `${year} padel rackets`,
    intro: `Rackets listed as ${year} models by the brand or retailer, with a UK in-stock price today. Model years follow the brand's own naming, so a ${year} model may already be on sale before ${year}.`,
    basis: "Ranked for an all-round intermediate player. " + RULES_BASIS,
    profile: UPGRADE, keep: (r) => adult(r) && r.year === year, seeAll: `/rackets?year=${year}&ukStock=1`,
  })),
];

export function slugify(s: string): string {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function rankFor(all: Racket[], profile: Profile, keep: (r: Racket) => boolean): RankedRacket[] {
  const pool = all.filter(keep);
  // rankAll applies the engine's own exclusions (UK stock, budget, level, arm rules) and scores the rest
  return rankAll(pool, { ...profile, ukStockOnly: true })
    .map(({ racket, score }) => ({ racket, score, price: bestPrice(racket)!.priceGbp! }));
}

function summarise(ranked: RankedRacket[]) {
  const prices = ranked.map((x) => x.price);
  return { priceFrom: Math.min(...prices), priceTo: Math.max(...prices), brandCount: new Set(ranked.map((x) => x.racket.brand)).size };
}

function describe(noun: string, n: number, from: number, to: number, checked: string): string {
  return `${n} ${noun} in UK stock, from ${GBP(from)} to ${GBP(to)}, ranked by RacketBrief's open rules. Dated prices, unknown specs marked. Checked ${checked}.`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function ukDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso;
}

export function buildLandingPages(all: Racket[], generatedAt: string): LandingPage[] {
  const checked = ukDate(generatedAt);
  const out: LandingPage[] = [];
  for (const d of DEFS) {
    const ranked = rankFor(all, d.profile, d.keep);
    if (ranked.length < (d.min ?? MIN_LANDING_RACKETS)) continue;
    const s = summarise(ranked);
    out.push({
      slug: d.slug, kind: d.kind, group: d.group, path: `/best/${d.slug}`, navLabel: d.navLabel, h1: d.h1, metaTitle: d.metaTitle,
      description: describe(d.noun, ranked.length, s.priceFrom, s.priceTo, checked),
      intro: [
        `${ranked.length} ${d.noun} are in UK stock today, from ${GBP(s.priceFrom)} to ${GBP(s.priceTo)} across ${s.brandCount} ${s.brandCount === 1 ? "brand" : "brands"}. Prices last checked ${checked}.`,
        d.intro,
      ],
      basis: d.basis, total: ranked.length, ranked, ...s, seeAllHref: d.seeAll,
    });
  }
  // per-brand pages: every in-stock model the brand makes except junior frames
  const byBrand = new Map<string, Racket[]>();
  for (const r of all) if (r.audience !== "junior") (byBrand.get(r.brand) ?? byBrand.set(r.brand, []).get(r.brand)!).push(r);
  for (const [brand, rs] of [...byBrand].sort((a, b) => a[0].localeCompare(b[0]))) {
    const ranked = rankFor(rs, { ...UPGRADE, audience: "any" }, () => true);
    if (ranked.length < MIN_LANDING_RACKETS) continue;
    const s = summarise(ranked);
    const slug = slugify(brand);
    out.push({
      slug, kind: "brand", group: "By brand", path: `/brands/${slug}`, navLabel: brand,
      h1: `${brand} padel rackets in the UK`, metaTitle: `${brand} Padel Rackets: UK Prices and Specs`,
      description: describe(`${brand} padel rackets`, ranked.length, s.priceFrom, s.priceTo, checked),
      intro: [
        `${ranked.length} ${brand} padel rackets are in UK stock today, from ${GBP(s.priceFrom)} to ${GBP(s.priceTo)}. Prices last checked ${checked}.`,
        `Every ${brand} model we track is listed with its published shape, balance, weight and touch. Anything the brand or shops do not publish is marked as not published.`,
      ],
      basis: "Ranked for an all-round intermediate player, women's models included. " + RULES_BASIS,
      total: ranked.length, ranked, ...s, seeAllHref: `/rackets?brand=${encodeURIComponent(brand)}&ukStock=1`,
    });
  }
  return out;
}

// ---------- comparison pairs ----------

export interface ComparePair {
  slug: string; // `${idA}-vs-${idB}` with idA < idB
  a: Racket;
  b: Racket;
}

export function pairSlug(a: string, b: string): string {
  return a < b ? `${a}-vs-${b}` : `${b}-vs-${a}`;
}

/**
 * Curated, data-driven pairs: two in-stock unisex rackets from different brands with the same published shape,
 * the same model year and best UK prices within 25% of each other. Popularity proxy = how many public sources list the model.
 */
export function buildComparePairs(all: Racket[], max = MAX_COMPARE_PAIRS): ComparePair[] {
  const price = (r: Racket) => bestPrice(r)!.priceGbp!;
  const pool = all
    .filter((r) => adult(r) && bestPrice(r) != null && r.year != null && r.specs.shape.value && r.specs.balance.value && weightMid(r) != null && feel(r).confidence !== "low")
    .sort((x, y) => y.sources.length - x.sources.length || price(y) - price(x) || x.id.localeCompare(y.id))
    .slice(0, 120);
  const uses = new Map<string, number>();
  const seen = new Set<string>();
  const pairs: ComparePair[] = [];
  for (const a of pool) {
    if (pairs.length >= max) break;
    if ((uses.get(a.id) ?? 0) >= 1) continue;
    let best: Racket | null = null;
    for (const b of pool) {
      if (b.id === a.id || b.brand === a.brand || b.year !== a.year || b.specs.shape.value !== a.specs.shape.value) continue;
      if ((uses.get(b.id) ?? 0) >= 2 || seen.has(pairSlug(a.id, b.id))) continue;
      const gap = Math.abs(price(a) - price(b)) / Math.max(price(a), price(b));
      if (gap > 0.25) continue;
      if (!best || gap < Math.abs(price(a) - price(best)) / Math.max(price(a), price(best))) best = b;
    }
    if (!best) continue;
    const slug = pairSlug(a.id, best.id);
    seen.add(slug);
    uses.set(a.id, (uses.get(a.id) ?? 0) + 1);
    uses.set(best.id, (uses.get(best.id) ?? 0) + 1);
    const [x, y] = a.id < best.id ? [a, best] : [best, a];
    pairs.push({ slug, a: x, b: y });
  }
  return pairs;
}

export function parsePairSlug(slug: string): [string, string] | null {
  const i = slug.indexOf("-vs-");
  if (i < 1 || slug.indexOf("-vs-", i + 1) !== -1) return null;
  return [slug.slice(0, i), slug.slice(i + 4)];
}
