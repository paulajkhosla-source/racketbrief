import fs from "node:fs";
import path from "node:path";
import { SITE_URL } from "./site";

/**
 * /llms.txt, built from the catalogue data files at build time so every data
 * refresh updates it. Every figure comes from the data; a figure that is not
 * in the data is left out rather than guessed.
 */

export interface LlmsFigures {
  /** ISO date of the catalogue snapshot (rackets.json generatedAt). */
  refreshedAt: string | null;
  rackets: number | null;
  brands: number | null;
  listings: number | null;
  ukInStock: number | null;
  balls: number | null;
  ballBrands: number | null;
}

// Resolved per call: the app runs from app/, so the data sits in ../data.
const dataDir = () => path.resolve(process.cwd(), "..", "data", "catalogue");

function readJson(name: string): Record<string, unknown> | null {
  const file = path.join(dataDir(), name);
  try {
    if (!fs.existsSync(/*turbopackIgnore: true*/ file)) return null;
    return JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ file, "utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const count = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
const listLength = (v: unknown): number | null => (Array.isArray(v) ? v.length : null);
const distinctBrands = (v: unknown): number | null => {
  if (!Array.isArray(v)) return null;
  const set = new Set<string>();
  for (const item of v as { brand?: unknown }[]) {
    if (typeof item?.brand === "string" && item.brand) set.add(item.brand);
  }
  return set.size || null;
};
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v);

export function readLlmsFigures(): LlmsFigures {
  // Only the full catalogue counts: the sample fallback is not a real snapshot.
  const cat = readJson("rackets.json");
  const report = readJson("report.json");
  const ballsFile = readJson("balls.json");
  const rackets = cat && !cat.sample ? cat.rackets : null;
  const byBrand = report?.byBrand;
  const reportBrands =
    byBrand && typeof byBrand === "object" && !Array.isArray(byBrand)
      ? Object.keys(byBrand).length || null
      : null;

  return {
    refreshedAt: cat && isDate(cat.generatedAt) ? cat.generatedAt : null,
    rackets: listLength(rackets),
    brands: reportBrands ?? distinctBrands(rackets),
    listings: count(report?.sourceListings),
    ukInStock: count(report?.withUkInStockPrice),
    balls: ballsFile ? listLength(ballsFile.balls) : null,
    ballBrands: ballsFile ? distinctBrands(ballsFile.balls) : null,
  };
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2026-12-14" -> "14 December 2026", matching the original wording. */
function longDateUk(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : iso;
}

const fmt = (n: number) => n.toLocaleString("en-GB");
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function catalogueSentence(f: LlmsFigures): string | null {
  const date = f.refreshedAt ? ` (${longDateUk(f.refreshedAt)})` : "";
  const clauses: string[] = [];
  if (f.rackets != null) {
    let c = `covers ${fmt(f.rackets)} ${plural(f.rackets, "racket", "rackets")}`;
    if (f.brands != null) c += ` from ${fmt(f.brands)} ${plural(f.brands, "brand", "brands")}`;
    clauses.push(c);
  } else if (f.brands != null) {
    clauses.push(`covers ${fmt(f.brands)} ${plural(f.brands, "brand", "brands")}`);
  }
  if (f.listings != null) {
    clauses.push(`${clauses.length ? "built" : "is built"} from ${fmt(f.listings)} ${plural(f.listings, "listing", "listings")}`);
  }
  if (f.ukInStock != null) {
    clauses.push(`${clauses.length ? "with" : "has"} ${fmt(f.ukInStock)} showing a UK in-stock price`);
  }
  if (!clauses.length && !date) return null;
  if (!clauses.length) return `The current racket catalogue is dated${date}.`;
  const body =
    clauses.length > 1 ? `${clauses.slice(0, -1).join(", ")}, ${clauses[clauses.length - 1]}` : clauses[0];
  return `The current racket catalogue${date} ${body}.`;
}

function ballsSentence(f: LlmsFigures): string | null {
  if (f.balls == null && f.ballBrands == null) return null;
  if (f.balls == null) return `A separate balls catalogue covers ${fmt(f.ballBrands!)} ${plural(f.ballBrands!, "brand", "brands")}.`;
  let s = `A separate balls catalogue covers ${fmt(f.balls)} ${plural(f.balls, "model", "models")}`;
  if (f.ballBrands != null) s += ` from ${fmt(f.ballBrands)} ${plural(f.ballBrands, "brand", "brands")}`;
  return `${s}.`;
}

export function buildLlmsTxt(f: LlmsFigures = readLlmsFigures(), siteUrl: string = SITE_URL): string {
  const u = (p: string) => `${siteUrl}${p}`;
  const summary = [catalogueSentence(f), ballsSentence(f)].filter(Boolean).join(" ");
  const brandsIndex =
    f.brands != null
      ? `Index of the ${fmt(f.brands)} ${plural(f.brands, "brand", "brands")} in the catalogue.`
      : "Index of the brands in the catalogue.";

  const lines = [
    "# RacketBrief",
    "",
    "> An independent UK padel racket finder. It helps players choose the right racket using UK retailer prices and stock, published specifications, and a deterministic feel model. Unknown values are left blank and never guessed.",
    "",
    "RacketBrief is not a shop, distributor or brand partner. It tracks public UK retailer listings in pounds sterling and records a source, checked date and confidence on every specification and every price. When sources disagree, the conflict is shown rather than hidden. Rankings come from a published feel model and engine: the same answers always produce the same shortlist, and no brand can pay to move up a slot.",
    "",
    ...(summary ? [summary, ""] : []),
    `Base URL: ${u("/")}`,
    "",
    "## Find a racket",
    "",
    "The home page is the starting point. It offers four ways to a shortlist: buying a first racket, a guided upgrade path, finding something like a racket you already play, or an upgrade check on a specific pair. The first three paths ask a few questions and then rank the catalogue with the feel model. You can also browse every racket or compare two side by side.",
    "",
    `- [Home](${u("/")}): Entry point for the finder, with the four ways in and current UK catalogue figures.`,
    `- [Buying my first racket](${u("/find/first")}): Guided path for players choosing their first padel racket.`,
    `- [Ready to upgrade](${u("/find/upgrade")}): Guided path for players looking to move on from their current racket.`,
    `- [Like my racket](${u("/find/like")}): Finds rackets with a similar feel to one you already play.`,
    `- [All rackets](${u("/rackets")}): Searchable catalogue of every racket in the snapshot.`,
    `- [Compare rackets](${u("/compare")}): Pick two rackets for a head-to-head comparison. Curated pairs also have their own \`/compare/{pair}\` pages.`,
    `- [Upgrade check](${u("/upgrade")}): Spec-by-spec verdict on switching from one racket to another. Direction matters: Y is the racket you have, X is the one you are considering. Individual checks live at \`/upgrade/{y}-vs-{x}\`.`,
    "",
    "## Example racket pages",
    "",
    "Each racket lives at `/rackets/{id}` and leads with the product photo, UK prices and stock, feel scores, and published specs. Every spec shows its source, date and confidence. Missing values stay blank.",
    "",
    `- [NOX AT10 Genius 18K Alum 2027](${u("/rackets/nox-at10-genius-18k-alum-2027")})`,
    `- [Bullpadel Vertex 05 2027](${u("/rackets/bullpadel-vertex-05-2027")})`,
    `- [Adidas Metalbone 2027](${u("/rackets/adidas-metalbone-2027")})`,
    "",
    "## Brands and guides",
    "",
    `- [Brands](${u("/brands")}): ${brandsIndex} Each brand has a page at \`/brands/{slug}\`.`,
    `- [Best-of guides](${u("/best")}): Guides by level, budget, shape, feel and model year. Individual guides live at \`/best/{slug}\` and are only published when enough UK in-stock rackets qualify.`,
    "",
    "## How it works",
    "",
    `- [How we rank](${u("/how-we-rank")}): The published feel model and ranking engine — every rule, weight and feel-word definition. Feel scores are a spec-based approximation, not a laboratory test. Carbon K-count is not used for stiffness or feel.`,
    `- [About](${u("/about")}): What RacketBrief is, how the catalogue is gathered, current snapshot figures, and known limitations.`,
    "",
    "## Optional",
    "",
    `- [Padel balls](${u("/balls")}): UK prices, pack sizes and lab-backed speed or longevity scores where the evidence exists. Otherwise the score is left as "Not enough data".`,
    `- [Compare balls](${u("/balls/compare")}): Head-to-head comparison of padel balls. Individual balls live at \`/balls/{id}\`.`,
    `- [Image credits](${u("/image-credits")}): Credits for the product photographs used on the site.`,
    `- [Disclosure](${u("/disclosure")}): Commercial disclosure and independence statement.`,
    `- [Affiliate disclosure](${u("/affiliate-disclosure")}): How retailer links are disclosed.`,
    `- [Privacy](${u("/privacy")}): Privacy policy.`,
    `- [Contact](${u("/contact")}): How to get in touch.`,
    `- [Sitemap](${u("/sitemap.xml")}): Full list of indexable pages.`,
    "",
  ];
  return lines.join("\n");
}
