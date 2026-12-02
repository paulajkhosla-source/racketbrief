// RacketBrief recommendation engine v1. Builder-owned. Deterministic: same answers, same list.
// No LLM chooses, adds or reorders anything. Weights are printed on /how-we-rank.
import type { Racket, FeelScores, Shape } from "./types";
import { feel, feelWord, touchOf, weightMid, FEEL_WORDS, type FeelWord } from "./feel";

export const ENGINE_VERSION = "engine-1.0 (2 Dec 2026)";
export type Path = "first" | "upgrade" | "like";
export type Axis = "power" | "control" | "manoeuvrability" | "comfort" | "grip";
export const AXES: Axis[] = ["power", "control", "manoeuvrability", "comfort", "grip"];

export interface Profile {
  path: Path;
  budgetMax?: number | null;          // GBP, hard cap (null = no cap)
  arm?: "none" | "sometimes" | "often";
  frequency?: "rarely" | "weekly" | "often";
  weightPref?: "light" | "standard" | "heavy" | "unsure";
  level?: "beginner" | "intermediate" | "advanced";
  side?: "left" | "right" | "both";
  priority?: "control" | "allround" | "power";
  frustration?: "flies_long" | "lacks_punch" | "feels_heavy" | "mishits" | "arm_tired" | "none";
  spin?: boolean;
  likedId?: string;
  keep?: (FeelWord | Axis)[];
  change?: ("more_power" | "more_control" | "softer" | "lighter" | "cheaper" | "more_grip")[];
  audience?: "adult" | "any" | "women" | "junior"; // default "adult" = unisex only; "any" adds women's models
  ukStockOnly?: boolean;               // default true
}

export interface Pick {
  racket: Racket; feel: FeelScores; score: number; fit: number; // fit 1..5 dots
  role: "pick" | "cheaper_twin" | "step_up" | "other_brand" | "budget";
  reasons: string[]; tradeoffs: string[]; bestPrice: Racket["prices"][number] | null;
}
export interface Result { picks: Pick[]; dontBuy: string | null; considered: number; filteredOut: Record<string, number>; target: Record<Axis, number>; }

export const WEIGHTS = { axis: 1, feelWord: 2.5, similarity: { shape: 0.8, face: 0.5, carbonK: 0.3, core: 0.5, brand: 0, balance: 0.4, surface: 0.2, weight: 0.3 }, change: 1.5, levelPenalty: 1.5, lowConfidence: 2.5, mediumConfidence: 0.5, unknownShape: 1 };

/** Does racket r actually move in the requested direction compared with the liked racket? true / false / null (can't tell). */
export function movesToward(c: NonNullable<Profile["change"]>[number], r: Racket, f: FeelScores, liked: Racket, lf: FeelScores): boolean | null {
  switch (c) {
    case "more_power": return f.power > lf.power;
    case "more_control": return f.control > lf.control;
    case "softer": { const o = { soft: 0, medium: 1, firm: 2 } as const; return f.touch && lf.touch ? o[f.touch] < o[lf.touch] || f.comfort > lf.comfort : f.comfort > lf.comfort; }
    case "lighter": { const a = weightMid(r), b = weightMid(liked); return a != null && b != null ? a <= b - 5 : f.manoeuvrability > lf.manoeuvrability; }
    case "more_grip": return f.grip > lf.grip;
    case "cheaper": { const a = bestPrice(r)?.priceGbp, b = bestPrice(liked)?.priceGbp; return a && b ? a < b * 0.85 : null; }
  }
}

export const bestPrice = (r: Racket) => {
  const p = r.prices.filter((x) => x.priceGbp != null && x.inStock).sort((a, b) => a.priceGbp! - b.priceGbp!);
  return p[0] ?? null;
};
const anyGbp = (r: Racket) => r.prices.some((x) => x.priceGbp != null);

export function targetFor(p: Profile, liked?: Racket): Record<Axis, number> {
  if (p.path === "like" && liked) {
    const f = feel(liked);
    const t: Record<Axis, number> = { power: f.power, control: f.control, manoeuvrability: f.manoeuvrability, comfort: f.comfort, grip: f.grip };
    for (const c of p.change ?? []) {
      if (c === "more_power") { t.power += 1; t.control -= 0.5; }
      if (c === "more_control") { t.control += 1; t.power -= 0.5; }
      if (c === "softer") t.comfort += 1;
      if (c === "lighter") t.manoeuvrability += 1;
      if (c === "more_grip") t.grip += 1;
    }
    for (const k of AXES) t[k] = Math.max(1, Math.min(5, t[k]));
    return t;
  }
  const t: Record<Axis, number> = { power: 3, control: 3.5, manoeuvrability: 3.5, comfort: 3.5, grip: 3 };
  if (p.path === "first") { t.control = 4.5; t.comfort = 4.5; t.power = 2.5; t.manoeuvrability = 4; }
  if (p.priority === "power") { t.power = 4.5; t.control = 3; }
  if (p.priority === "control") { t.control = 4.5; t.power = 2.5; }
  if (p.side === "left") t.power += 0.5;
  if (p.side === "right") t.control += 0.5;
  if (p.arm === "sometimes") t.comfort = Math.max(t.comfort, 4);
  if (p.arm === "often") t.comfort = 5;
  if (p.weightPref === "light") t.manoeuvrability = 4.5;
  if (p.weightPref === "heavy") { t.manoeuvrability = 2.5; t.power += 0.5; }
  if (p.frustration === "flies_long") { t.control += 0.5; t.power -= 0.5; }
  if (p.frustration === "lacks_punch") t.power += 1;
  if (p.frustration === "feels_heavy") t.manoeuvrability = 4.5;
  if (p.frustration === "mishits") t.control = Math.max(t.control, 4.5);
  if (p.frustration === "arm_tired") t.comfort = Math.max(t.comfort, 4.5);
  if (p.spin) t.grip = 4;
  for (const k of AXES) t[k] = Math.max(1, Math.min(5, t[k]));
  return t;
}

function levelOf(p: Profile): "beginner" | "intermediate" | "advanced" {
  if (p.level) return p.level;
  if (p.path === "first") return "beginner";
  return p.frequency === "often" ? "advanced" : "intermediate";
}

function exclusion(r: Racket, f: FeelScores, p: Profile): string | null {
  const price = bestPrice(r);
  const ukOnly = p.ukStockOnly ?? true;
  if (ukOnly && !price) return "no UK in-stock price";
  if (p.budgetMax && price && price.priceGbp! > p.budgetMax) return "over budget";
  if (p.budgetMax && !price && !anyGbp(r)) return "no price to check budget";
  const aud = p.audience ?? "adult";
  if (aud === "junior" && r.audience !== "junior") return "not a junior racket";
  if (aud !== "junior" && r.audience === "junior") return "junior racket";
  if (aud === "adult" && r.audience === "women" && p.weightPref !== "light") return "women's model (choose 'women' or 'any' to include)";
  if (aud === "women" && r.audience !== "women") return "not a women's model";
  if (p.arm === "often") {
    if (f.touch === "firm") return "firm touch with a sore arm";
    if (f.touch == null) return "touch unknown with a sore arm";
    if (r.specs.balance.value === "high") return "high balance with a sore arm";
  }
  if (p.arm === "sometimes" && f.touch === "firm") return "firm touch with a sore arm";
  if (levelOf(p) === "beginner") {
    if (r.specs.shape.value === "diamond") return "diamond for a beginner";
    if (r.specs.level.value === "pro") return "pro-level frame for a beginner";
  }
  return null;
}

function score(r: Racket, f: FeelScores, p: Profile, t: Record<Axis, number>, liked?: Racket): number {
  let s = 0;
  for (const k of AXES) s += WEIGHTS.axis * (4 - Math.abs(t[k] - f[k]));
  if (p.path === "like" && liked) {
    for (const k of p.keep ?? []) {
      if (k in FEEL_WORDS) { const v = feelWord(r, k as FeelWord); s += WEIGHTS.feelWord * (v == null ? 0.4 : v); }
    }
    const a = r.specs, b = liked.specs;
    if (a.shape.value && a.shape.value === b.shape.value) s += WEIGHTS.similarity.shape;
    if (a.face.value && a.face.value === b.face.value) s += WEIGHTS.similarity.face;
    if (a.carbonK.value && a.carbonK.value === b.carbonK.value) s += WEIGHTS.similarity.carbonK;
    if (a.core.value && a.core.value === b.core.value) s += WEIGHTS.similarity.core;
    if (r.brand === liked.brand) s += WEIGHTS.similarity.brand;
    if (a.balance.value && a.balance.value === b.balance.value) s += WEIGHTS.similarity.balance;
    if (a.surface.value && a.surface.value === b.surface.value) s += WEIGHTS.similarity.surface;
    const wa = weightMid(r), wb = weightMid(liked);
    if (wa != null && wb != null && Math.abs(wa - wb) <= 10) s += WEIGHTS.similarity.weight;
    const lf = feel(liked);
    for (const c of p.change ?? []) { if (c === "cheaper") continue; const m = movesToward(c, r, f, liked, lf); if (m === true) s += WEIGHTS.change; else if (m === false) s -= WEIGHTS.change; }
  } else {
    if (p.spin) { const v = feelWord(r, "bite"); s += WEIGHTS.feelWord * 0.6 * (v ?? 0.4); }
  }
  const lv = levelOf(p), rl = r.specs.level.value;
  if (rl) {
    const order = { beginner: 0, intermediate: 1, advanced: 2, pro: 3 } as const;
    const gap = order[rl] - order[lv];
    if (gap >= 2 || gap <= -2) s -= WEIGHTS.levelPenalty;
  }
  // unknown specs default to neutral feel scores, so penalise them enough that well-documented rackets win ties
  if (f.confidence === "low") s -= WEIGHTS.lowConfidence; else if (f.confidence === "medium") s -= WEIGHTS.mediumConfidence;
  if (!r.specs.shape.value) s -= WEIGHTS.unknownShape;
  if (p.path === "like" && p.change?.includes("cheaper") && liked) {
    const a = bestPrice(r)?.priceGbp, b = bestPrice(liked)?.priceGbp;
    if (a && b) s += a < b * 0.85 ? WEIGHTS.change : -WEIGHTS.change;
  }
  return s;
}

const FACE_WORD: Record<string, string> = { carbon: "carbon", aluminised_carbon: "aluminised carbon", hybrid: "carbon/fibreglass", fibreglass: "fibreglass" };
const CORE_WORD: Record<string, string> = { foam_soft: "soft foam core", eva_soft: "soft EVA core", eva_medium: "medium EVA core", eva_multi: "multilayer EVA core", eva_firm: "firm EVA core", eva: "EVA core", foam: "foam core" };
const BAL_WORD: Record<string, string> = { low: "low", medium: "even", mid_high: "mid-high", high: "high" };
function keepReason(w: FeelWord, r: Racket, f: FeelScores): string {
  const s = r.specs; const k = s.carbonK.value ? `${s.carbonK.value}K ` : "";
  switch (w) {
    case "connection": return `Keeps the connection: ${k}${FACE_WORD[s.face.value ?? ""] ?? ""} face with a ${f.touch} touch.`;
    case "bite": return `Keeps the bite: ${s.surface.value === "rough_sand" ? "sand-grit" : "3D-textured"} face for spin.`;
    case "plush": return `Keeps it plush: ${s.shape.value} shape, ${FACE_WORD[s.face.value ?? ""]} face and a ${CORE_WORD[s.core.value ?? ""]}.`;
    case "easy_power": return `Keeps the easy power: ${CORE_WORD[s.core.value ?? ""]} with ${BAL_WORD[s.balance.value ?? ""]} balance.`;
  }
}

const SHAPE_WORD: Record<Shape, string> = { round: "round", teardrop: "teardrop", hybrid: "hybrid", diamond: "diamond" };

export function explain(r: Racket, f: FeelScores, p: Profile, t: Record<Axis, number>, liked?: Racket) {
  const reasons: string[] = []; const tradeoffs: string[] = [];
  const s = r.specs;
  if (p.path === "like" && liked) {
    const same: string[] = [];
    if (s.shape.value && s.shape.value === liked.specs.shape.value) same.push(`the same ${SHAPE_WORD[s.shape.value]} shape`);
    if (s.face.value && s.face.value === liked.specs.face.value) same.push(s.carbonK.value && s.carbonK.value === liked.specs.carbonK.value ? `the same ${s.carbonK.value}K ${s.face.value === "aluminised_carbon" ? "aluminised carbon" : "carbon"} face` : "the same face material");
    if (s.core.value && s.core.value === liked.specs.core.value) same.push("the same core type");
    if (familyKey(r) === familyKey(liked)) reasons.push(`The same ${liked.brand} ${liked.model} line${r.year ? ` (${r.year} version)` : ""}: closest thing to yours.`);
    else if (same.length) reasons.push(`Shares ${same.join(", ")} with your ${liked.brand} ${liked.model}.`);
    for (const k of p.keep ?? []) if (k in FEEL_WORDS) { const v = feelWord(r, k as FeelWord); if (v != null && v >= 0.75) reasons.push(keepReason(k as FeelWord, r, f)); }
    const lf = feel(liked);
    if (p.change?.includes("more_power") && f.power > lf.power) reasons.push(`More power on paper (${f.power} vs ${lf.power} out of 5).`);
    if (p.change?.includes("lighter") && f.manoeuvrability > lf.manoeuvrability) reasons.push("Quicker in the hand than yours.");
    if (p.change?.includes("softer") && f.comfort > lf.comfort) reasons.push("Softer and kinder on the arm than yours.");
    if (p.change?.includes("more_control") && f.control > lf.control) reasons.push(`More control on paper (${f.control} vs ${lf.control} out of 5).`);
    if (p.change?.includes("more_grip") && f.grip > lf.grip) reasons.push("Rougher face than yours, so more help with spin.");
    const missed = (p.change ?? []).filter((c) => movesToward(c, r, f, liked, lf) === false);
    const MISS: Record<string, string> = { more_power: "Not more powerful than yours on paper.", more_control: "Not more controlled than yours on paper.", softer: "Not softer than yours on its published materials.", lighter: "Not lighter than yours.", more_grip: "No more grip than yours.", cheaper: "Not cheaper than yours today." };
    for (const c of missed) tradeoffs.push(MISS[c]);
    const a = bestPrice(r)?.priceGbp, b = bestPrice(liked)?.priceGbp;
    if (a && b && a < b * 0.9) reasons.push(`About £${Math.round(b - a)} cheaper than yours at today's best UK price.`);
  } else {
    const best = [...AXES].sort((x, y) => Math.abs(t[x] - f[x]) - Math.abs(t[y] - f[y]) || f[y] - f[x]).slice(0, 2);
    const words: Record<Axis, string> = { power: "power", control: "control", manoeuvrability: "quick handling", comfort: "arm comfort", grip: "spin grip" };
    reasons.push(`Matches what you asked for on ${words[best[0]]} and ${words[best[1]]}.`);
    if (s.shape.value === "round") reasons.push("Round shape: the biggest, most central sweet spot, so mishits still go over.");
    if (s.shape.value === "teardrop" || s.shape.value === "hybrid") reasons.push("Teardrop/hybrid: a bit of everything, the shape most regular players settle on.");
    if (s.shape.value === "diamond") reasons.push("Diamond with the weight up top: the most help on smashes.");
    if (p.arm && p.arm !== "none" && f.comfort >= 4) reasons.push("Soft enough to be kind to a sore arm, on its published materials.");
  }
  if (f.touch) reasons.push(`Touch: ${f.touch}${s.statedFeel.value ? " (stated by the source)" : " (worked out from core and face)"}.`);
  // trade-offs
  const worst = [...AXES].sort((x, y) => (t[y] - f[y]) - (t[x] - f[x]))[0];
  const gap = t[worst] - f[worst];
  const tw: Record<Axis, string> = { power: "Less free power than you asked for; smashes need more work.", control: "Less forgiving than you asked for; off-centre hits are punished more.", manoeuvrability: "Slower in the hand than you asked for at the net.", comfort: "Firmer on the arm than you asked for.", grip: "Smoother face, so less help with spin." };
  if (gap >= 0.75) tradeoffs.push(tw[worst]);
  if (s.shape.value === "diamond") tradeoffs.push("Diamond shapes have a smaller, higher sweet spot.");
  if (s.balance.value === "high") tradeoffs.push("High balance puts more load on the arm in long matches.");
  if (f.missing.length) tradeoffs.push(`Not published: ${f.missing.map((m) => ({ carbonK: "carbon K" } as Record<string, string>)[m] ?? m).join(", ")}. Those parts of the feel score are neutral guesses, so treat this pick as less certain.`);
  for (const n of f.notes) tradeoffs.push(n);
  const conflicts = (Object.entries(s) as [string, any][]).filter(([, v]) => v?.conflict?.length).map(([k]) => k);
  const FIELD: Record<string, string> = { shape: "shape", balance: "balance", weightMin: "weight", weightMax: "weight", face: "face", carbonK: "carbon K", core: "core", surface: "surface", level: "level", thicknessMm: "thickness", statedFeel: "stated feel", adjustableWeight: "weight system" };
  const cf = [...new Set(conflicts.map((c) => FIELD[c] ?? c))];
  if (cf.length) tradeoffs.push(`Sources disagree on ${cf.join(", ")}; we show the brand's own figure where we have it, otherwise the most common one.`);
  if (!tradeoffs.length) tradeoffs.push("No obvious drawback for your answers; try one before you buy if you can.");
  return { reasons: reasons.slice(0, 4), tradeoffs: tradeoffs.slice(0, 3) };
}

// Family = brand + first two model words, ignoring "Alum" and edition names, so yearly refreshes and colourways group together.
export const familyKey = (r: Racket) => `${r.brand}|${r.model.toLowerCase().split(/\s+/).filter((w) => w !== "alum").slice(0, 2).join(" ")}`.toLowerCase();

/** Full ranked list of eligible rackets (used by tests and the "see more" view). */
export function rankAll(all: Racket[], p: Profile): { racket: Racket; score: number }[] {
  const liked = p.likedId ? all.find((r) => r.id === p.likedId) : undefined;
  const t = targetFor(p, liked);
  return all.filter((r) => r.id !== liked?.id).map((r) => ({ r, f: feel(r) })).filter(({ r, f }) => !exclusion(r, f, p))
    .map(({ r, f }) => ({ racket: r, score: score(r, f, p, t, liked) })).sort((a, b) => b.score - a.score || a.racket.id.localeCompare(b.racket.id));
}

export function recommend(all: Racket[], p: Profile): Result {
  const liked = p.likedId ? all.find((r) => r.id === p.likedId) : undefined;
  const t = targetFor(p, liked);
  const filteredOut: Record<string, number> = {};
  const scored: Pick[] = [];
  for (const r of all) {
    if (liked && (r.id === liked.id)) continue;
    const f = feel(r);
    const ex = exclusion(r, f, p);
    if (ex) { filteredOut[ex] = (filteredOut[ex] ?? 0) + 1; continue; }
    const sc = score(r, f, p, t, liked);
    scored.push({ racket: r, feel: f, score: sc, fit: 0, role: "pick", reasons: [], tradeoffs: [], bestPrice: bestPrice(r) });
  }
  // tie-breaks: score, then higher confidence, then newer year, then cheaper, then id
  const conf = { high: 2, medium: 1, low: 0 } as const;
  scored.sort((a, b) => b.score - a.score || conf[b.feel.confidence] - conf[a.feel.confidence] || (b.racket.year ?? 0) - (a.racket.year ?? 0) || (a.bestPrice?.priceGbp ?? 9e9) - (b.bestPrice?.priceGbp ?? 9e9) || a.racket.id.localeCompare(b.racket.id));
  const picks: Pick[] = []; const brandCount: Record<string, number> = {}; const fam = new Set<string>();
  const take = (x: Pick, role: Pick["role"]) => { picks.push({ ...x, role }); brandCount[x.racket.brand] = (brandCount[x.racket.brand] ?? 0) + 1; fam.add(familyKey(x.racket)); };
  if (liked) fam.add(familyKey(liked)); // the liked racket's own family (other years) is only offered as a cheaper twin
  // a requested change is a hard requirement for every new pick when the specs can tell (unknown = allowed, flagged in trade-offs)
  const lf = liked ? feel(liked) : undefined;
  const meets = (x: Pick) => !liked || !lf || (p.change ?? []).every((c) => movesToward(c, x.racket, x.feel, liked, lf) !== false);
  const ok = (x: Pick) => meets(x) && !picks.some((q) => q.racket.id === x.racket.id) && !fam.has(familyKey(x.racket)) && (brandCount[x.racket.brand] ?? 0) < 2;
  for (const x of scored) { if (picks.length >= 3) break; if (ok(x)) take(x, "pick"); }
  const top = picks[0];
  if (top) {
    const tp = (liked ? bestPrice(liked)?.priceGbp : null) ?? top.bestPrice?.priceGbp;
    const sameFam = liked && (p.change ?? []).every((c) => c === "cheaper") ? scored.find((x) => familyKey(x.racket) === familyKey(liked) && tp && x.bestPrice?.priceGbp && x.bestPrice.priceGbp <= tp * 0.8 && !picks.some((q) => q.racket.id === x.racket.id)) : undefined;
    const twin = sameFam ?? scored.find((x) => ok(x) && tp && x.bestPrice?.priceGbp && x.bestPrice.priceGbp <= tp * 0.8 && x.score >= top.score - 3);
    if (twin && (twin === sameFam || meets(twin))) take(twin, p.path === "first" ? "budget" : "cheaper_twin");
    const brands = new Set(picks.map((q) => q.racket.brand));
    const other = scored.find((x) => ok(x) && !brands.has(x.racket.brand));
    if (other && picks.length < 5) take(other, "other_brand");
  }
  for (const x of scored) { if (picks.length >= 5) break; if (ok(x)) take(x, "pick"); }
  for (const q of picks) {
    // fit dots are absolute, not relative: mean distance from the target on the five axes, minus one dot for low-confidence specs
    const d = AXES.reduce((a, k) => a + Math.abs(t[k] - q.feel[k]), 0) / AXES.length;
    q.fit = Math.max(1, (d <= 0.25 ? 5 : d <= 0.5 ? 4 : d <= 0.9 ? 3 : d <= 1.4 ? 2 : 1) - (q.feel.confidence === "low" ? 1 : 0));
    const e = explain(q.racket, q.feel, p, t, liked); q.reasons = e.reasons; q.tradeoffs = e.tradeoffs;
  }
  let dontBuy: string | null = null;
  if (p.path === "like" && liked && !(p.change?.length)) {
    const ls = score(liked, feel(liked), p, t, liked);
    if (top && ls >= top.score) dontBuy = `On specs, nothing beats your ${liked.brand} ${liked.model} for what you want to keep. If it isn't broken, keep playing it; these are the closest alternatives.`;
  }
  return { picks: picks.slice(0, 5), dontBuy, considered: all.length, filteredOut, target: t };
}

// Encode/decode a profile into a short share URL query string.
export function encodeProfile(p: Profile): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v != null && v !== "" && !(Array.isArray(v) && !v.length)) q.set(k, Array.isArray(v) ? v.join(",") : String(v));
  return q.toString();
}
export function decodeProfile(qs: string | URLSearchParams): Profile {
  const q = typeof qs === "string" ? new URLSearchParams(qs) : qs;
  const arr = (k: string) => (q.get(k) ? q.get(k)!.split(",").filter(Boolean) : undefined);
  const num = (k: string) => (q.get(k) ? Number(q.get(k)) : undefined);
  return {
    path: (q.get("path") as Path) ?? "upgrade", budgetMax: num("budgetMax") ?? null, arm: (q.get("arm") as any) ?? undefined,
    frequency: (q.get("frequency") as any) ?? undefined, weightPref: (q.get("weightPref") as any) ?? undefined, level: (q.get("level") as any) ?? undefined,
    side: (q.get("side") as any) ?? undefined, priority: (q.get("priority") as any) ?? undefined, frustration: (q.get("frustration") as any) ?? undefined,
    spin: q.get("spin") === "true" ? true : undefined, likedId: q.get("likedId") ?? undefined, keep: arr("keep") as any, change: arr("change") as any,
    audience: (q.get("audience") as any) ?? undefined, ukStockOnly: q.get("ukStockOnly") === "false" ? false : undefined,
  };
}
export { feel, feelWord, touchOf, weightMid, FEEL_WORDS };
