// RacketBrief upgrade check: "I have racket Y and I'm thinking of buying X".
// Pure and deterministic, built on the feel model (engine/feel.ts). No LLM, no guessing:
// a dimension is only compared when BOTH rackets publish the specs it is worked out from.
// Anything else is "Unknown" and the verdict says it is limited.
import type { BalanceBand, Racket, Shape } from "./types";
import { feel, touchOf, weightMid } from "./feel";
import { bestPrice } from "./engine";

export const UPGRADE_MODEL_VERSION = "upgrade-1.0 (2 Dec 2026)";

export type RowKey = "shape" | "balance" | "weight" | "stiffness" | "sweetSpot" | "power" | "control" | "comfort" | "price";
export type Direction = "same" | "up" | "down" | "unknown";
/** 0 = no change we can tell, 1 = slight, 2 = clear */
export type Size = 0 | 1 | 2;

export interface UpgradeRow {
  key: RowKey;
  label: string;
  /** Display value for Y (the racket you have) and X (the one you are considering). "Unknown" when not published. */
  y: string;
  x: string;
  known: boolean;           // both sides known, so a comparison was made
  direction: Direction;     // direction of change from Y to X
  size: Size;
  /** The comparison rests on partial specs (for example power without the face or core). */
  partial: boolean;
  /** One plain sentence about this row. */
  text: string;
}

export type Completeness = "full" | "limited" | "minimal";

export interface UpgradeVerdict {
  version: string;
  same: boolean;               // Y and X are the same racket
  rows: UpgradeRow[];
  completeness: Completeness;
  /** Rows (of the six core dimensions) that could not be compared, with the reason. */
  unknown: { key: RowKey; label: string; reason: string }[];
  knownCore: number;           // of CORE_KEYS.length
  headline: string;
  details: string[];           // slight changes, price, same-model note
  armNote: string | null;
  limitedNote: string | null;
}

/** The dimensions the completeness label counts. Price is shown but is not a spec; comfort is derived from the others. */
export const CORE_KEYS: RowKey[] = ["balance", "weight", "stiffness", "sweetSpot", "power", "control"];

const name = (r: Racket) => `${r.brand} ${r.model}${r.year ? ` ${r.year}` : ""}`;
const UNKNOWN = "Unknown";

const SHAPE_NAME: Record<Shape, string> = { round: "Round", teardrop: "Teardrop", hybrid: "Hybrid", diamond: "Diamond" };
const BAL_NAME: Record<BalanceBand, string> = { low: "Low (head-light)", medium: "Medium (even)", mid_high: "Mid-high", high: "High (head-heavy)" };
const BAL_ORD: Record<BalanceBand, number> = { low: 0, medium: 1, mid_high: 2, high: 3 };
const TOUCH_ORD = { soft: 0, medium: 1, firm: 2 } as const;
const TOUCH_NAME = { soft: "Soft", medium: "Medium", firm: "Firm" } as const;
// Sweet spot is read from shape alone, the same rule the shape guides use: round is largest and most central,
// diamond is smallest and highest. Hybrid shapes vary by model, so they are only comparable with another hybrid.
const SWEET_ORD: Partial<Record<Shape, number>> = { diamond: 0, teardrop: 1, round: 2 };
const SWEET_NAME: Record<Shape, string> = { round: "Large, central", teardrop: "Medium", hybrid: "Varies by model", diamond: "Small, high" };

const money = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? `£${Math.round(n)}` : `£${n.toFixed(2)}`);
const sizeOf = (steps: number): Size => (steps >= 2 ? 2 : steps === 1 ? 1 : 0);
const dir = (d: number): Direction => (d > 0 ? "up" : d < 0 ? "down" : "same");

function weightText(r: Racket): string {
  const a = r.specs.weightMin.value, b = r.specs.weightMax.value;
  if (a == null && b == null) return UNKNOWN;
  if (a != null && b != null) return a === b ? `${a}g` : `${a}-${b}g`;
  return `${a ?? b}g`;
}

/** Stiffness is the feel model's touch (soft, medium, firm). Only used when the core hardness or a stated feel is published. */
export function stiffnessOf(r: Racket): "soft" | "medium" | "firm" | null {
  const s = r.specs;
  if (s.statedFeel.value) return touchOf(r);
  const c = s.core.value;
  if (!c || c === "eva" || c === "foam") return null; // material named but hardness not stated: do not read it from the face alone
  return touchOf(r);
}

function unknownRow(key: RowKey, label: string, y: string, x: string, reason: string): UpgradeRow {
  return { key, label, y, x, known: false, direction: "unknown", size: 0, partial: false, text: reason };
}

function missingBoth(y: Racket, x: Racket, yHas: boolean, xHas: boolean, what: string): string {
  if (!yHas && !xHas) return `${what} is not published for either racket.`;
  return `${what} is not published for ${!yHas ? name(y) : name(x)}.`;
}

export function upgradeCheck(y: Racket, x: Racket): UpgradeVerdict {
  const same = y.id === x.id;
  const fy = feel(y), fx = feel(x);
  const ys = y.specs, xs = x.specs;
  const rows: UpgradeRow[] = [];

  // Shape (shown; its consequence is the sweet spot row)
  {
    const a = ys.shape.value, b = xs.shape.value;
    const yv = a ? SHAPE_NAME[a] : UNKNOWN, xv = b ? SHAPE_NAME[b] : UNKNOWN;
    rows.push(a && b
      ? { key: "shape", label: "Shape", y: yv, x: xv, known: true, direction: a === b ? "same" : "unknown", size: 0, partial: false, text: a === b ? `Both are ${SHAPE_NAME[a].toLowerCase()} shapes.` : `${SHAPE_NAME[a]} to ${SHAPE_NAME[b].toLowerCase()}.` }
      : unknownRow("shape", "Shape", yv, xv, missingBoth(y, x, !!a, !!b, "Shape")));
  }

  // Balance
  {
    const a = ys.balance.value, b = xs.balance.value;
    const yv = a ? BAL_NAME[a] : UNKNOWN, xv = b ? BAL_NAME[b] : UNKNOWN;
    if (a && b) {
      const d = BAL_ORD[b] - BAL_ORD[a];
      rows.push({ key: "balance", label: "Balance", y: yv, x: xv, known: true, direction: dir(d), size: sizeOf(Math.abs(d)), partial: false,
        text: d === 0 ? "The same balance band." : `${d > 0 ? "Further towards the head (more head-heavy)" : "Further towards the handle (more head-light)"}${Math.abs(d) >= 2 ? ", by two or more bands" : ", by one band"}.` });
    } else rows.push(unknownRow("balance", "Balance", yv, xv, missingBoth(y, x, !!a, !!b, "Balance")));
  }

  // Weight (midpoint of the published range)
  {
    const a = weightMid(y), b = weightMid(x);
    const yv = weightText(y), xv = weightText(x);
    if (a != null && b != null) {
      const d = b - a, ad = Math.abs(d);
      const size: Size = ad < 3 ? 0 : ad < 8 ? 1 : 2;
      rows.push({ key: "weight", label: "Weight", y: yv, x: xv, known: true, direction: size === 0 ? "same" : dir(d), size, partial: false,
        text: size === 0 ? "About the same published weight." : `About ${Math.round(ad)}g ${d > 0 ? "heavier" : "lighter"} on published weight (midpoints).` });
    } else rows.push(unknownRow("weight", "Weight", yv, xv, missingBoth(y, x, a != null, b != null, "Weight")));
  }

  // Stiffness (feel model touch, only from a published core hardness or stated feel)
  {
    const a = stiffnessOf(y), b = stiffnessOf(x);
    const yv = a ? TOUCH_NAME[a] : UNKNOWN, xv = b ? TOUCH_NAME[b] : UNKNOWN;
    if (a && b) {
      const d = TOUCH_ORD[b] - TOUCH_ORD[a];
      rows.push({ key: "stiffness", label: "Stiffness (touch)", y: yv, x: xv, known: true, direction: dir(d), size: d === 0 ? 0 : 2, partial: false, // touch has only three levels, so any step is a clear change
        text: d === 0 ? "The same touch." : `${d > 0 ? "Firmer" : "Softer"} touch, read from the core and face.` });
    } else rows.push(unknownRow("stiffness", "Stiffness (touch)", yv, xv, missingBoth(y, x, !!a, !!b, "Core hardness (so stiffness)")));
  }

  // Sweet spot (from shape)
  {
    const a = ys.shape.value, b = xs.shape.value;
    const yv = a ? SWEET_NAME[a] : UNKNOWN, xv = b ? SWEET_NAME[b] : UNKNOWN;
    if (a && b && (a === b || (SWEET_ORD[a] != null && SWEET_ORD[b] != null))) {
      const d = a === b ? 0 : SWEET_ORD[b]! - SWEET_ORD[a]!; // up = larger, more forgiving
      rows.push({ key: "sweetSpot", label: "Sweet spot (from shape)", y: yv, x: xv, known: true, direction: dir(d), size: sizeOf(Math.abs(d)), partial: false,
        text: d === 0 ? "The same shape, so a similar sweet spot." : `${d > 0 ? "A larger, more central sweet spot" : "A smaller, higher sweet spot"} (read from shape, not measured).` });
    } else if (a && b) {
      rows.push(unknownRow("sweetSpot", "Sweet spot (from shape)", yv, xv, "Hybrid shapes vary by model, so the sweet spot can't be compared with a different shape."));
    } else rows.push(unknownRow("sweetSpot", "Sweet spot (from shape)", yv, xv, missingBoth(y, x, !!a, !!b, "Shape (so sweet spot)")));
  }

  // Power and control: shape and balance are the main drivers, face and core only nudge them
  const axisRow = (key: "power" | "control" | "comfort", label: string, up: string, down: string): UpgradeRow => {
    const need = key === "comfort"
      ? (r: Racket) => !!r.specs.balance.value && !!(r.specs.core.value || r.specs.face.value || r.specs.statedFeel.value)
      : (r: Racket) => !!r.specs.shape.value && !!r.specs.balance.value;
    const partialOf = (r: Racket) => key === "power" ? !r.specs.face.value || !r.specs.core.value
      : key === "control" ? !r.specs.core.value
      : !(r.specs.core.value && r.specs.face.value);
    const yk = need(y), xk = need(x);
    const yv = yk ? `${fy[key]}/5` : UNKNOWN, xv = xk ? `${fx[key]}/5` : UNKNOWN;
    if (!yk || !xk) {
      const what = key === "comfort" ? "Balance plus a face or core" : "Shape and balance";
      return unknownRow(key, label, yv, xv, `${what} (needed for ${label.toLowerCase()}) ${!yk && !xk ? "are not published for either racket" : `are not published for ${!yk ? name(y) : name(x)}`}.`);
    }
    const partial = partialOf(y) || partialOf(x);
    const d = fx[key] - fy[key];
    let size: Size = Math.abs(d) >= 1 ? 2 : Math.abs(d) >= 0.5 ? 1 : 0;
    if (partial && size === 1) size = 0; // a half-point shift on partial specs is inside the noise
    const direction: Direction = size === 0 ? "same" : dir(d);
    return { key, label, y: yv, x: xv, known: true, direction, size, partial,
      text: size === 0 ? `No clear difference in estimated ${label.toLowerCase()}${partial ? " (some specs are missing, so this is a rougher estimate)" : ""}.`
        : `${d > 0 ? up : down}${partial ? " (rougher estimate: some specs are missing)" : ""}.` };
  };
  rows.push(axisRow("power", "Power", "Higher estimated power", "Lower estimated power"));
  rows.push(axisRow("control", "Control", "Higher estimated control", "Lower estimated control"));
  rows.push(axisRow("comfort", "Arm comfort", "Kinder on the arm (estimated)", "Harder on the arm (estimated)"));

  // Price
  {
    const pa = bestPrice(y)?.priceGbp ?? null, pb = bestPrice(x)?.priceGbp ?? null;
    const yv = pa != null ? money(pa) : "Unknown (not in UK stock)", xv = pb != null ? money(pb) : "Unknown (not in UK stock)";
    if (pa != null && pb != null) {
      const d = pb - pa, ad = Math.abs(d);
      const size: Size = ad < 5 || ad / Math.max(pa, pb) < 0.05 ? 0 : ad / Math.max(pa, pb) >= 0.25 ? 2 : 1;
      rows.push({ key: "price", label: "Best UK in-stock price", y: yv, x: xv, known: true, direction: size === 0 ? "same" : dir(d), size, partial: false,
        text: size === 0 ? "About the same best UK price." : `${money(ad)} ${d > 0 ? "more" : "less"} at the best UK in-stock price.` });
    } else rows.push(unknownRow("price", "Best UK in-stock price", yv, xv, `${pa == null && pb == null ? "Neither racket has" : `${pa == null ? name(y) : name(x)} has no`} UK in-stock price today.`));
  }

  const byKey = Object.fromEntries(rows.map((r) => [r.key, r])) as Record<RowKey, UpgradeRow>;
  const unknown = CORE_KEYS.filter((k) => !byKey[k].known).map((k) => ({ key: k, label: byKey[k].label, reason: byKey[k].text }));
  const knownCore = CORE_KEYS.length - unknown.length;
  const completeness: Completeness = knownCore === CORE_KEYS.length ? "full" : knownCore >= 2 ? "limited" : "minimal";

  // Words for the verdict. Each phrase reads after "X is ...".
  const PHRASE: Partial<Record<RowKey, [string, string]>> = {
    power: ["more powerful", "less powerful"],
    control: ["easier to control", "harder to control"],
    balance: ["more head-heavy", "more head-light"],
    weight: ["heavier", "lighter"],
    stiffness: ["firmer", "softer"],
    sweetSpot: ["more forgiving on mishits", "less forgiving on mishits"],
    comfort: ["kinder on the arm", "harder on the arm"],
  };
  const ORDER: RowKey[] = ["power", "control", "balance", "weight", "stiffness", "sweetSpot", "comfort"];
  const phr = (k: RowKey) => PHRASE[k]![byKey[k].direction === "up" ? 0 : 1];
  const list = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
  const clear = ORDER.filter((k) => byKey[k].known && byKey[k].size === 2 && byKey[k].direction !== "same");
  const slight = ORDER.filter((k) => byKey[k].known && byKey[k].size === 1 && byKey[k].direction !== "same");
  const nx = name(x), ny = name(y);

  let headline: string;
  const details: string[] = [];
  if (same) headline = "That's the same racket, so there is nothing to compare. Pick a different one.";
  else if (completeness === "minimal") headline = `Not enough is published to say how ${nx} differs from ${ny}.`;
  else if (clear.length) headline = `Compared with ${ny}, ${nx} is noticeably ${list(clear.map(phr))}.`;
  else if (slight.length) headline = `${nx} is close to ${ny}: only small differences on the specs we have.`;
  else headline = `${nx} and ${ny} look very similar on the specs we have.`;
  if (!same && completeness !== "minimal" && clear.length && slight.length) details.push(`It is also slightly ${list(slight.map(phr))}.`);
  if (!same && completeness !== "minimal" && !clear.length && slight.length) details.push(`${nx} is slightly ${list(slight.map(phr))}.`);
  const price = byKey.price;
  if (!same && price.known) {
    const pa = bestPrice(y)!.priceGbp!, pb = bestPrice(x)!.priceGbp!;
    details.push(price.size === 0 ? "Best UK in-stock prices are about the same." : `${nx} costs ${money(Math.abs(pb - pa))} ${pb > pa ? "more" : "less"} at the best UK in-stock price (${money(pb)} against ${money(pa)}).`);
  }
  if (!same && y.brand === x.brand && y.model.toLowerCase() === x.model.toLowerCase() && y.year && x.year && y.year !== x.year)
    details.push(`These are the ${Math.min(y.year, x.year)} and ${Math.max(y.year, x.year)} versions of the same model. Brands do change specs between years and shops don't always update their listings, so check the version you actually own.`);

  // Arm load: only from specs we know. Firmer, more head-heavy or heavier all raise it.
  let armNote: string | null = null;
  if (!same) {
    const factors: string[] = [];
    const eases: string[] = [];
    if (byKey.stiffness.known && byKey.stiffness.direction === "up") factors.push("firmer");
    if (byKey.stiffness.known && byKey.stiffness.direction === "down") eases.push("softer");
    if (byKey.balance.known && byKey.balance.direction === "up") factors.push("more head-heavy");
    if (byKey.balance.known && byKey.balance.direction === "down") eases.push("more head-light");
    if (byKey.weight.known && byKey.weight.direction === "up" && byKey.weight.size === 2) factors.push("heavier");
    if (byKey.weight.known && byKey.weight.direction === "down" && byKey.weight.size === 2) eases.push("lighter");
    const ARM_WORD: Record<string, string> = { stiffness: "touch", balance: "balance", weight: "weight" };
    const armUnknown = (["stiffness", "balance", "weight"] as RowKey[]).filter((k) => !byKey[k].known).map((k) => ARM_WORD[k]);
    const gap = armUnknown.length ? ` We can't see ${list(armUnknown)} for one or both, so this is not the full picture.` : "";
    if (factors.length >= 2 || (factors.length === 1 && byKey.balance.size === 2 && byKey.balance.direction === "up")) {
      armNote = `A bigger change than it looks if you have elbow or shoulder trouble: ${nx} is ${list(factors)}.${gap} Try one before you buy, and see a physio if the pain is already there.`;
    } else if (factors.length === 1) {
      armNote = `If you have elbow trouble, note that ${nx} is ${factors[0]} than ${ny}.${gap}`;
    } else if (eases.length) {
      armNote = `Arm-wise, ${nx} should be no harder on the arm than ${ny}: it is ${list(eases)}.${gap}`;
    } else if (armUnknown.length) {
      armNote = `We can't judge the arm load: ${list(armUnknown)} ${armUnknown.length > 1 ? "are" : "is"} not published for one or both rackets.`;
    }
    if (y.audience !== x.audience && (y.audience === "junior" || x.audience === "junior")) details.push("One of these is a junior racket, so the sizes and weights are not like for like.");
  }

  let limitedNote: string | null = null;
  if (!same && completeness !== "full") {
    limitedNote = completeness === "minimal"
      ? `Verdict limited: only ${knownCore} of ${CORE_KEYS.length} core specs are published for both rackets, which is not enough to give a view.`
      : `Verdict limited: ${unknown.length} of ${CORE_KEYS.length} core specs can't be compared because they are unknown for one or both rackets (${list(unknown.map((u) => u.label.toLowerCase().replace(" (from shape)", "").replace(" (touch)", "")))}). We only describe what is published; nothing here is guessed.`;
  }

  return { version: UPGRADE_MODEL_VERSION, same, rows, completeness, unknown, knownCore, headline, details, armNote, limitedNote };
}

/** Slug for an upgrade page: the racket you have, then the one you are considering. Direction matters. */
export const upgradeSlug = (yId: string, xId: string) => `${yId}-vs-${xId}`;
