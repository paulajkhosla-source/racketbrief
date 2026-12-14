import type {
  Audience,
  BalanceBand,
  CoreType,
  FaceMaterial,
  FeelScores,
  Level,
  Shape,
  Surface,
} from "@engine/types";
import type { Path, Profile } from "@engine/engine";
import type { CompareEntry } from "./compareEntry";

export interface SlimRacket extends CompareEntry {
  audience: Audience;
  shape: Shape | null;
  balance: BalanceBand | null;
  weightMin: number | null;
  weightMax: number | null;
  weightMid: number | null;
  face: FaceMaterial | null;
  core: CoreType | null;
  surface: Surface | null;
  level: Level | null;
  touch: FeelScores["touch"];
  confidence: FeelScores["confidence"];
  documentedSpecs: number;
  hasConflict: boolean;
  bestPriceGbp: number | null;
  anyGbp: boolean;
  ukInStock: boolean;
  feel: {
    power: number;
    control: number;
    comfort: number;
  };
}

export type PickerRacket = CompareEntry & Pick<SlimRacket, "bestPriceGbp" | "ukInStock">;
export type CatalogueRacket = Omit<SlimRacket, "confidence" | "anyGbp">;
type CountRacket = Pick<SlimRacket,
  "id" | "audience" | "shape" | "balance" | "level" | "touch" | "bestPriceGbp" | "anyGbp"
>;
export type QuizCatalogue =
  | { path: "like"; slimItems: (CountRacket & PickerRacket)[] }
  | { path: Exclude<Path, "like">; slimItems: CountRacket[] };

// Project actual objects at the boundary. Narrower types alone still serialise every field.
export function toPickerRacket({ id, brand, model, year, photo, bestPriceGbp, ukInStock }: SlimRacket): PickerRacket {
  return { id, brand, model, year, photo, bestPriceGbp, ukInStock };
}

export function toCatalogueRacket({ confidence, anyGbp, ...item }: SlimRacket): CatalogueRacket {
  return item;
}

function toCountRacket({ id, audience, shape, balance, level, touch, bestPriceGbp, anyGbp }: SlimRacket): CountRacket {
  return { id, audience, shape, balance, level, touch, bestPriceGbp, anyGbp };
}

export function quizCatalogue(path: Path, items: SlimRacket[]): QuizCatalogue {
  if (path === "like") {
    return { path, slimItems: items.map((r) => ({ ...toCountRacket(r), ...toPickerRacket(r) })) };
  }
  return { path, slimItems: items.map(toCountRacket) };
}

function levelOf(p: Profile): "beginner" | "intermediate" | "advanced" {
  if (p.level) return p.level;
  if (p.path === "first") return "beginner";
  return p.frequency === "often" ? "advanced" : "intermediate";
}

/**
 * Mirrors engine/engine.ts exclusion() exactly on CountRacket[] so the quiz
 * live counter is 100% consistent with recommend() without shipping full JSON.
 */
export function isExcludedSlim(r: CountRacket, p: Profile): string | null {
  if (p.likedId && r.id === p.likedId) return "selected racket";
  const hasPrice = r.bestPriceGbp != null;
  const ukOnly = p.ukStockOnly ?? true;
  if (ukOnly && !hasPrice) return "no UK in-stock price";
  if (p.budgetMax && hasPrice && r.bestPriceGbp! > p.budgetMax) return "over budget";
  if (p.budgetMax && !hasPrice && !r.anyGbp) return "no price to check budget";
  const aud = p.audience ?? "adult";
  if (aud === "junior" && r.audience !== "junior") return "not a junior racket";
  if (aud !== "junior" && r.audience === "junior") return "junior racket";
  if (aud === "adult" && r.audience === "women" && p.weightPref !== "light")
    return "women's model (choose 'women' or 'any' to include)";
  if (aud === "women" && r.audience !== "women") return "not a women's model";
  if (p.arm === "often") {
    if (r.touch === "firm") return "firm touch with a sore arm";
    if (r.touch == null) return "touch unknown with a sore arm";
    if (r.balance === "high") return "high balance with a sore arm";
  }
  if (p.arm === "sometimes" && r.touch === "firm") return "firm touch with a sore arm";
  if (levelOf(p) === "beginner") {
    if (r.shape === "diamond") return "diamond for a beginner";
    if (r.level === "pro") return "pro-level frame for a beginner";
  }
  return null;
}

export function countMatchingSlim(items: CountRacket[], profile: Profile): number {
  let count = 0;
  for (const r of items) {
    if (!isExcludedSlim(r, profile)) count++;
  }
  return count;
}

function normalise(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function fuzzySearchSlim<T extends PickerRacket>(items: T[], rawQuery: string, limit = 16): T[] {
  const q = normalise(rawQuery);
  if (!q) {
    return [...items]
      .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model))
      .slice(0, limit);
  }
  const tokens = q.split(" ").filter(Boolean);
  const scored: { item: T; score: number }[] = [];

  for (const item of items) {
    const full = normalise(`${item.brand} ${item.model} ${item.year ?? ""}`);
    const modelNorm = normalise(item.model);
    const brandNorm = normalise(item.brand);

    let sc = 0;
    if (full === q) sc += 200;
    else if (full.startsWith(q)) sc += 120;
    else if (modelNorm.startsWith(q)) sc += 110;
    else if (full.includes(q)) sc += 80;

    let allTokensHit = true;
    let tokenHits = 0;
    for (const tok of tokens) {
      if (full.includes(tok)) {
        tokenHits++;
        if (brandNorm.startsWith(tok) || modelNorm.startsWith(tok)) sc += 30;
        else sc += 18;
      } else {
        // Subsequence fuzzy fallback for minor typos / shorthand like "at10" or "vtx"
        let ti = 0;
        for (let i = 0; i < full.length && ti < tok.length; i++) {
          if (full[i] === tok[ti]) ti++;
        }
        if (ti === tok.length && tok.length >= 2) {
          tokenHits += 0.6;
          sc += 6;
        } else {
          allTokensHit = false;
        }
      }
    }

    if (sc > 0 && (allTokensHit || tokenHits >= tokens.length * 0.6)) {
      if (allTokensHit) sc += 25;
      if (item.ukInStock) sc += 4;
      scored.push({ item, score: sc });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (b.item.year ?? 0) - (a.item.year ?? 0) ||
      a.item.brand.localeCompare(b.item.brand) ||
      a.item.model.localeCompare(b.item.model)
  );

  return scored.slice(0, limit).map((x) => x.item);
}
