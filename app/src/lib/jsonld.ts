// Pure JSON-LD builders (schema.org). Only fields the catalogue actually knows are emitted:
// unknown specs are omitted, never guessed. Imports are type-only and relative so vitest can load this file.
import type { Racket } from "../../../engine/types";
import type { Ball } from "../../../engine/balls";

export type JsonLd = Record<string, unknown>;

const LEVEL_WORD: Record<string, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", pro: "Pro" };
const SHAPE_WORD: Record<string, string> = { round: "Round", teardrop: "Teardrop", hybrid: "Hybrid", diamond: "Diamond" };
const BALANCE_WORD: Record<string, string> = { low: "Low (head-light)", medium: "Medium (even)", mid_high: "Mid-high", high: "High (head-heavy)" };
const FACE_WORD: Record<string, string> = { fibreglass: "Fibreglass", hybrid: "Hybrid (carbon + fibreglass)", carbon: "Carbon", aluminised_carbon: "Aluminised carbon" };
const SURFACE_WORD: Record<string, string> = { smooth: "Smooth", rough_3d: "3D rough", rough_sand: "Sand grit" };
const CORE_WORD: Record<string, string> = { foam_soft: "Soft foam", eva_soft: "Soft EVA", eva_medium: "Medium EVA", eva_multi: "Multilayer EVA", eva_firm: "Firm EVA", eva: "EVA", foam: "Foam" };

export function racketName(r: Pick<Racket, "brand" | "model" | "year">): string {
  return `${r.brand} ${r.model}${r.year ? ` (${r.year})` : ""}`;
}

type Abs = (path: string) => string;

function prop(name: string, value: string | number, unitCode?: string): JsonLd {
  return unitCode
    ? { "@type": "PropertyValue", name, value, unitCode }
    : { "@type": "PropertyValue", name, value };
}

export function productDescription(r: Racket): string {
  const s = r.specs;
  const bits: string[] = [];
  if (s.shape.value) bits.push(`${SHAPE_WORD[s.shape.value].toLowerCase()} shape`);
  if (s.balance.value) bits.push(`${BALANCE_WORD[s.balance.value].toLowerCase()} balance`);
  if (s.face.value) bits.push(`${FACE_WORD[s.face.value].toLowerCase()} face`);
  if (s.core.value) bits.push(`${CORE_WORD[s.core.value].replace(/^(?!EVA)\w/, (c) => c.toLowerCase())} core`);
  const head = `${racketName(r)} padel racket`;
  return bits.length ? `${head}: ${bits.join(", ")}. Specs and UK prices with sources on RacketBrief.` : `${head}. Published specs and UK prices with sources on RacketBrief; unknown specs are marked as not published.`;
}

export function buildProductJsonLd(r: Racket, abs: Abs, imageUrl?: string | null): JsonLd {
  const s = r.specs;
  const props: JsonLd[] = [];
  if (s.shape.value) props.push(prop("Shape", SHAPE_WORD[s.shape.value]));
  if (s.balance.value) props.push(prop("Balance", BALANCE_WORD[s.balance.value]));
  if (s.weightMin.value != null) props.push(prop("Weight (min)", s.weightMin.value, "GRM"));
  if (s.weightMax.value != null) props.push(prop("Weight (max)", s.weightMax.value, "GRM"));
  if (s.face.value) props.push(prop("Face material", FACE_WORD[s.face.value]));
  if (s.carbonK.value != null) props.push(prop("Carbon weave (K)", s.carbonK.value));
  if (s.core.value) props.push(prop("Core", CORE_WORD[s.core.value]));
  if (s.surface.value) props.push(prop("Surface finish", SURFACE_WORD[s.surface.value]));
  if (s.level.value) props.push(prop("Intended level", LEVEL_WORD[s.level.value]));
  if (s.thicknessMm.value != null) props.push(prop("Profile thickness", s.thicknessMm.value, "MMT"));

  // GBP-priced listings only. If any is in stock, list only those; otherwise list them all as out of stock.
  const gbp = r.prices.filter((p) => p.priceGbp != null);
  const live = gbp.filter((p) => p.inStock);
  const listed = live.length ? live : gbp;
  const offers = listed.map((p) => ({
    "@type": "Offer",
    url: p.url,
    priceCurrency: "GBP",
    price: Number(p.priceGbp!.toFixed(2)),
    availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    seller: { "@type": "Organization", name: p.retailer },
  }));

  const out: JsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: racketName(r),
    brand: { "@type": "Brand", name: r.brand },
    category: "Padel rackets",
    description: productDescription(r),
    url: abs(`/rackets/${r.id}`),
  };
  if (imageUrl) out.image = abs(imageUrl);
  if (props.length) out.additionalProperty = props;
  if (offers.length) {
    const prices = listed.map((p) => p.priceGbp!);
    out.offers = {
      "@type": "AggregateOffer",
      priceCurrency: "GBP",
      lowPrice: Number(Math.min(...prices).toFixed(2)),
      highPrice: Number(Math.max(...prices).toFixed(2)),
      offerCount: offers.length,
      offers,
    };
  }
  return out;
}

export function buildBreadcrumbJsonLd(crumbs: { name: string; path: string }[], abs: Abs): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })),
  };
}

export function buildItemListJsonLd(name: string, items: { name: string; path: string }[], abs: Abs): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: abs(it.path) })),
  };
}

/** Safe to embed in <script type="application/ld+json">: escapes "<" so data can never close the tag. */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// ---- Padel balls ----

/** Product JSON-LD for a ball: only stated fields; GBP offers only (in-stock ones when any are in stock). */
export function buildBallProductJsonLd(b: Ball, abs: Abs, imageUrl?: string | null): JsonLd {
  const s = b.specs;
  const props: JsonLd[] = [];
  if (s.type.value) props.push(prop("Type", s.type.value === "pressurised" ? "Pressurised" : "Pressureless"));
  if (s.ballsPerCan.value != null) props.push(prop("Balls per can", s.ballsPerCan.value));
  if (s.felt.value) props.push(prop("Felt", s.felt.value));
  if (s.core.value) props.push(prop("Core", s.core.value));
  if (s.approvals.value?.length) props.push(prop("Approvals", s.approvals.value.join(", ")));
  if (s.altitude.value) props.push(prop("Altitude", s.altitude.value));
  const gbp = b.prices.filter((p) => p.priceGbp != null);
  const live = gbp.filter((p) => p.inStock);
  const listed = live.length ? live : gbp;
  const out: JsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${b.brand} ${b.model} padel balls`,
    brand: { "@type": "Brand", name: b.brand },
    category: "Padel balls",
    description: `${b.brand} ${b.model} padel balls: stated specs, speed and durability evidence with sources, and dated UK prices per can and per ball.`,
    url: abs(`/balls/${b.id}`),
  };
  if (imageUrl) out.image = abs(imageUrl);
  if (props.length) out.additionalProperty = props;
  if (listed.length) {
    const prices = listed.map((p) => p.priceGbp!);
    out.offers = {
      "@type": "AggregateOffer",
      priceCurrency: "GBP",
      lowPrice: Number(Math.min(...prices).toFixed(2)),
      highPrice: Number(Math.max(...prices).toFixed(2)),
      offerCount: listed.length,
      offers: listed.map((p) => ({
        "@type": "Offer",
        url: p.url,
        priceCurrency: "GBP",
        price: Number(p.priceGbp!.toFixed(2)),
        availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        seller: { "@type": "Organization", name: p.retailer },
      })),
    };
  }
  return out;
}
