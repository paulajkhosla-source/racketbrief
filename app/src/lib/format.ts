import type {
  Audience,
  BalanceBand,
  Confidence,
  CoreType,
  FaceMaterial,
  Level,
  Racket,
  Shape,
  Surface,
} from "@engine/types";
import type { Axis, Pick } from "@engine/engine";

export const SHAPE_LABEL: Record<Shape, string> = {
  round: "Round",
  teardrop: "Teardrop",
  hybrid: "Hybrid",
  diamond: "Diamond",
};

export const BALANCE_LABEL: Record<BalanceBand, string> = {
  low: "Low (head-light)",
  medium: "Medium (even)",
  mid_high: "Mid-high",
  high: "High (head-heavy)",
};

export const BALANCE_SHORT: Record<BalanceBand, string> = {
  low: "Low balance",
  medium: "Even balance",
  mid_high: "Mid-high balance",
  high: "High balance",
};

export const FACE_LABEL: Record<FaceMaterial, string> = {
  fibreglass: "Fibreglass",
  hybrid: "Hybrid (carbon + fibreglass)",
  carbon: "Carbon",
  aluminised_carbon: "Aluminised carbon",
};

export const CORE_LABEL: Record<CoreType, string> = {
  foam_soft: "Soft foam",
  eva_soft: "Soft EVA",
  eva_medium: "Medium EVA",
  eva_multi: "Multilayer EVA",
  eva_firm: "Firm EVA",
  eva: "EVA (hardness not stated)",
  foam: "Foam (hardness not stated)",
};

export const SURFACE_LABEL: Record<Surface, string> = {
  smooth: "Smooth",
  rough_3d: "3D rough",
  rough_sand: "Sand grit",
};

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  pro: "Pro",
};

export const AUDIENCE_LABEL: Record<Audience, string> = {
  unisex: "Unisex",
  women: "Women's",
  junior: "Junior",
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  published: "Brand published",
  retailer: "Retailer listed",
  inferred: "Inferred",
};

export const ROLE_META: Record<
  Pick["role"],
  { label: string; description: string; tone: "volt" | "blue" | "emerald" | "amber" | "slate" }
> = {
  pick: {
    label: "Top match",
    description: "Closest overall match to your brief",
    tone: "volt",
  },
  cheaper_twin: {
    label: "Cheaper twin",
    description: "Very similar feel for noticeably less",
    tone: "emerald",
  },
  budget: {
    label: "Best value",
    description: "Strong starter option that keeps spend down",
    tone: "emerald",
  },
  other_brand: {
    label: "Different brand",
    description: "Worth cross-shopping outside the top brand",
    tone: "blue",
  },
  step_up: {
    label: "Step up",
    description: "Room to grow as your game sharpens",
    tone: "amber",
  },
};

export const AXIS_LABEL: Record<Axis, string> = {
  power: "Power",
  control: "Control",
  manoeuvrability: "Manoeuvrability",
  comfort: "Arm comfort",
  grip: "Spin grip",
};

export const SPEC_LABELS: Record<keyof Racket["specs"], string> = {
  shape: "Shape",
  balance: "Balance",
  weightMin: "Weight (min)",
  weightMax: "Weight (max)",
  face: "Face material",
  carbonK: "Carbon weave",
  core: "Core",
  surface: "Surface finish",
  level: "Intended level",
  thicknessMm: "Profile thickness",
  statedFeel: "Stated touch",
  adjustableWeight: "Adjustable weight",
};

export function formatPriceGbp(price: number | null | undefined): string {
  if (price == null || Number.isNaN(price)) return "Price unavailable";
  const isWhole = Math.abs(price - Math.round(price)) < 0.005;
  return isWhole ? `£${Math.round(price)}` : `£${price.toFixed(2)}`;
}

export function formatRawPrice(priceRaw: number, currency: string): string {
  if (currency.toUpperCase() === "GBP") return formatPriceGbp(priceRaw);
  const symbol = currency.toUpperCase() === "EUR" ? "€" : `${currency} `;
  const isWhole = Math.abs(priceRaw - Math.round(priceRaw)) < 0.005;
  return `${symbol}${isWhole ? Math.round(priceRaw) : priceRaw.toFixed(2)}`;
}

const MONTHS_GB = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatDateUk(iso: string | null | undefined): string {
  if (!iso) return "Unknown date";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (monthIdx < 0 || monthIdx > 11) return iso;
  return `${day} ${MONTHS_GB[monthIdx]} ${year}`;
}

export function weightLabel(min: number | null | undefined, max: number | null | undefined): string {
  if (min == null && max != null) return "Max weight";
  if (max == null && min != null) return "Min weight";
  return "Weight";
}

export function formatWeight(min: number | null | undefined, max: number | null | undefined): string {
  if (min == null && max == null) return "Not published";
  if (min != null && max != null) {
    return min === max ? `${min}g` : `${min}–${max}g`;
  }
  return `${min ?? max}g`;
}

export function formatSpecValue(key: keyof Racket["specs"], value: unknown): string {
  if (value == null) return "Not published";
  switch (key) {
    case "shape":
      return SHAPE_LABEL[value as Shape] ?? String(value);
    case "balance":
      return BALANCE_LABEL[value as BalanceBand] ?? String(value);
    case "weightMin":
    case "weightMax":
      return `${value}g`;
    case "face":
      return FACE_LABEL[value as FaceMaterial] ?? String(value);
    case "carbonK":
      return `${value}K`;
    case "core":
      return CORE_LABEL[value as CoreType] ?? String(value);
    case "surface":
      return SURFACE_LABEL[value as Surface] ?? String(value);
    case "level":
      return LEVEL_LABEL[value as Level] ?? String(value);
    case "thicknessMm":
      return `${value}mm`;
    case "statedFeel":
      return value === "hard" ? "Firm (stated)" : `${String(value)[0].toUpperCase()}${String(value).slice(1)}`;
    case "adjustableWeight":
      return value ? "Yes" : "No";
    default:
      return String(value);
  }
}

export function getConflictingSpecs(r: Racket): (keyof Racket["specs"])[] {
  return (Object.keys(r.specs) as (keyof Racket["specs"])[]).filter(
    (k) => Boolean(r.specs[k]?.conflict?.length)
  );
}

export function getSpecConflictEntry(
  key: keyof Racket["specs"],
  sourced: Racket["specs"][keyof Racket["specs"]]
) {
  const conflicts = sourced?.conflict;
  if (!conflicts?.length) return null;
  return {
    specLabel: SPEC_LABELS[key],
    chosenValue: formatSpecValue(key, sourced.value),
    chosenSource: sourced.source,
    alternatives: conflicts.map((c) => ({
      valueLabel: formatSpecValue(key, c.value),
      source: c.source,
      url: c.url,
    })),
  };
}

export function getRacketConflictEntries(r: Racket) {
  const out = [];
  for (const key of Object.keys(r.specs) as (keyof Racket["specs"])[]) {
    const entry = getSpecConflictEntry(key, r.specs[key]);
    if (entry) out.push(entry);
  }
  return out;
}

export function formatTouch(touch: "soft" | "medium" | "firm" | null): string {
  if (!touch) return "Not published";
  if (touch === "soft") return "Soft touch";
  if (touch === "medium") return "Medium touch";
  return "Firm touch";
}
