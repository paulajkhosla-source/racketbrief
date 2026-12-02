// RacketBrief feel model v1. Builder-owned. Transparent rules, published on /how-we-rank.
// It derives spec-based APPROXIMATIONS of feel from published materials and geometry.
// It does not measure physics. Carbon K-count is never used here (similarity only, see engine.ts).
import type { Racket, FeelScores, Shape, BalanceBand, FaceMaterial, CoreType, Surface } from "./types";

export const FEEL_MODEL_VERSION = "feel-1.0 (2 Dec 2026)";

// Each table is printed verbatim on the How we rank page.
export const RULES = {
  power: {
    shape: { round: 2, teardrop: 3, hybrid: 3.5, diamond: 4.5 } as Record<Shape, number>,
    balance: { low: -0.4, medium: 0, mid_high: 0.4, high: 0.7 } as Record<BalanceBand, number>,
    face: { fibreglass: -0.4, hybrid: 0, carbon: 0.3, aluminised_carbon: 0.3 } as Record<FaceMaterial, number>,
    core: { foam_soft: -0.2, eva_soft: 0, eva_medium: 0.2, eva_multi: 0.2, eva_firm: 0.4, eva: 0.1, foam: 0 } as Record<CoreType, number>,
  },
  control: {
    shape: { round: 4.5, teardrop: 3.5, hybrid: 3.5, diamond: 2.5 } as Record<Shape, number>,
    balance: { low: 0.5, medium: 0.2, mid_high: -0.2, high: -0.6 } as Record<BalanceBand, number>,
    core: { foam_soft: -0.3, eva_soft: -0.1, eva_medium: 0.1, eva_multi: 0.1, eva_firm: 0.3, eva: 0, foam: 0 } as Record<CoreType, number>,
  },
  manoeuvrability: {
    base: 3,
    balance: { low: 1, medium: 0.3, mid_high: -0.3, high: -0.8 } as Record<BalanceBand, number>,
    // midpoint weight in grams
    weight: [[0, 355, 0.8], [355, 363, 0.3], [363, 370, 0], [370, 375, -0.3], [375, 999, -0.7]] as [number, number, number][],
  },
  comfort: {
    base: 3,
    face: { fibreglass: 1, hybrid: 0.5, carbon: 0, aluminised_carbon: 0 } as Record<FaceMaterial, number>,
    core: { foam_soft: 1, eva_soft: 0.7, eva_multi: 0.3, eva_medium: 0, eva_firm: -0.8, eva: 0, foam: 0 } as Record<CoreType, number>,
    balance: { low: 0.3, medium: 0, mid_high: -0.2, high: -0.5 } as Record<BalanceBand, number>,
    statedFeel: { soft: 0.5, medium: 0, hard: -0.7 },
  },
  grip: {
    surface: { smooth: 1.5, rough_3d: 3.5, rough_sand: 4 } as Record<Surface, number>,
    firmTouchBonus: 0.5,
  },
  touch: {
    // touch score: <= -1 soft, >= 1.5 firm, else medium
    core: { foam_soft: -2, eva_soft: -1, eva_medium: 0, eva_multi: 0, eva_firm: 2, eva: 0, foam: 0 } as Record<CoreType, number>,
    face: { fibreglass: -1, hybrid: -0.5, carbon: 0.5, aluminised_carbon: 0.5 } as Record<FaceMaterial, number>,
  },
};

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n * 2) / 2));
export const weightMid = (r: Racket): number | null => {
  const a = r.specs.weightMin.value, b = r.specs.weightMax.value;
  if (a == null && b == null) return null;
  return ((a ?? b!) + (b ?? a!)) / 2;
};

export function touchOf(r: Racket): FeelScores["touch"] {
  const s = r.specs;
  if (s.statedFeel.value) return s.statedFeel.value === "hard" ? "firm" : s.statedFeel.value;
  if (!s.core.value) return null;
  const t = RULES.touch.core[s.core.value] + (s.face.value ? RULES.touch.face[s.face.value] : 0);
  return t <= -1 ? "soft" : t >= 1.5 ? "firm" : "medium";
}

export function feel(r: Racket): FeelScores {
  const s = r.specs;
  const missing: string[] = [];
  const notes: string[] = [];
  const need = ["shape", "balance", "face", "core", "surface"] as const;
  for (const k of need) if (s[k].value == null) missing.push(k);
  if (weightMid(r) == null) missing.push("weight");
  const sh = s.shape.value, ba = s.balance.value, fa = s.face.value, co = s.core.value, su = s.surface.value;
  const wm = weightMid(r);

  let power = sh ? RULES.power.shape[sh] : 3;
  if (ba) power += RULES.power.balance[ba];
  if (fa) power += RULES.power.face[fa];
  if (co) power += RULES.power.core[co];

  let control = sh ? RULES.control.shape[sh] : 3;
  if (ba) control += RULES.control.balance[ba];
  if (co) control += RULES.control.core[co];

  let man = RULES.manoeuvrability.base;
  if (ba) man += RULES.manoeuvrability.balance[ba];
  if (wm != null) for (const [lo, hi, d] of RULES.manoeuvrability.weight) if (wm >= lo && wm < hi) man += d;

  let comfort = RULES.comfort.base;
  if (fa) comfort += RULES.comfort.face[fa];
  if (co) comfort += RULES.comfort.core[co];
  if (ba) comfort += RULES.comfort.balance[ba];
  if (s.statedFeel.value) comfort += RULES.comfort.statedFeel[s.statedFeel.value];

  const touch = touchOf(r);
  let grip = su ? RULES.grip.surface[su] : 2.5;
  if (touch === "firm") grip += RULES.grip.firmTouchBonus;

  if (!co && !s.statedFeel.value) notes.push("Core not published, so touch and comfort are uncertain.");
  if ((co === "eva" || co === "foam") && !s.statedFeel.value) notes.push(`${co === "eva" ? "EVA" : "Foam"} core, but its hardness isn't published; touch is read from the face alone.`);
  if (!su) notes.push("Surface finish not published, so grip is a neutral guess.");
  if (s.weightMin.value != null && s.weightMax.value != null && s.weightMax.value - s.weightMin.value >= 15)
    notes.push("Wide weight range: ask the shop to weigh it if your arm is sensitive.");
  let known = 6 - missing.length;
  if ((co === "eva" || co === "foam") && !s.statedFeel.value) known -= 1;
  const confidence = known >= 6 ? "high" : known >= 4 ? "medium" : "low";
  return { power: clamp(power), control: clamp(control), manoeuvrability: clamp(man), comfort: clamp(comfort), grip: clamp(grip), touch, confidence, missing, notes };
}

// Feel words: spec-based approximations, each returns 0..1 or null when the needed specs are unknown.
export type FeelWord = "connection" | "bite" | "plush" | "easy_power";
export const FEEL_WORDS: Record<FeelWord, { label: string; plain: string; rule: string; caveat: string }> = {
  connection: { label: "Connection", plain: "You feel the ball on the face, crisp rather than bouncy.", rule: "Medium or firm touch + carbon or aluminised-carbon face; soft foam or soft EVA cores excluded.", caveat: "A proxy for crisp feedback, not a lab measurement." },
  bite: { label: "Bite", plain: "The face grips the ball so spin comes easily.", rule: "Rough (sand or 3D) surface, helped by a medium or firm touch.", caveat: "Grit wears down with play." },
  plush: { label: "Plush and forgiving", plain: "Soft, comfortable, mishits still go over.", rule: "Round, teardrop or hybrid shape + fibreglass or hybrid face + soft core.", caveat: "Comfort comes at the cost of crisp feedback." },
  easy_power: { label: "Easy power", plain: "The ball flies off without a big swing.", rule: "Soft or multilayer EVA core + mid-high or high balance.", caveat: "Helps slower swings; firm diamonds need more racket-head speed." },
};

export function feelWord(r: Racket, w: FeelWord): number | null {
  const s = r.specs; const t = touchOf(r);
  switch (w) {
    case "connection": {
      if (!t || !s.face.value) return null;
      if (s.core.value === "foam_soft" || s.core.value === "eva_soft") return 0.2;
      const face = s.face.value === "carbon" || s.face.value === "aluminised_carbon" ? 1 : s.face.value === "hybrid" ? 0.5 : 0;
      const tt = t === "soft" ? 0 : 1;
      return (face + tt) / 2;
    }
    case "bite": {
      if (!s.surface.value) return null;
      const base = s.surface.value === "rough_sand" ? 0.9 : s.surface.value === "rough_3d" ? 0.75 : 0.1;
      return Math.min(1, base + (t === "medium" || t === "firm" ? 0.1 : 0));
    }
    case "plush": {
      if (!s.shape.value || !s.face.value || !s.core.value) return null;
      const shape = s.shape.value === "diamond" ? 0 : 1;
      const face = s.face.value === "fibreglass" ? 1 : s.face.value === "hybrid" ? 0.7 : 0.2;
      const core = s.core.value === "foam_soft" || s.core.value === "eva_soft" ? 1 : s.core.value === "eva_multi" ? 0.5 : 0;
      return (shape + face + core) / 3;
    }
    case "easy_power": {
      if (!s.core.value || !s.balance.value) return null;
      const core = s.core.value === "eva_soft" || s.core.value === "eva_multi" || s.core.value === "foam_soft" ? 1 : 0.3;
      const bal = s.balance.value === "high" || s.balance.value === "mid_high" ? 1 : s.balance.value === "medium" ? 0.5 : 0;
      return (core + bal) / 2;
    }
  }
}
