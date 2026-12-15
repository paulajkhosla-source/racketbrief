import { AXES, decodeProfile, movesToward, touchOf, type Axis, type Pick, type Profile } from "../../../engine/engine";
import type { FeelScores, Racket } from "../../../engine/types";
import { supportsAxis } from "./supportedAxes";

// The engine treats false and omitted as equivalent. The quiz needs to know
// which answer to show after following an edit, print or full-list link.
export function finderProfile(params: URLSearchParams): Profile {
  const profile = decodeProfile(params);
  if (params.get("spin") === "false") profile.spin = false;
  return profile;
}

// A target derived from a liked model has the same evidence limits as its
// baseline. The full engine target is still used to compute rank and fit.
export function evidencedScores(racket: Racket, values: Record<Axis, number>) {
  const visible: Partial<Record<Axis, number>> = {};
  for (const axis of AXES) {
    if (supportsAxis(axis, racket.specs)) visible[axis] = values[axis];
  }
  return visible;
}

function comparable(axis: Axis, racket: Racket, liked?: Racket) {
  return supportsAxis(axis, racket.specs) && (!liked || supportsAxis(axis, liked.specs));
}

function hasWeightRange({ specs }: Racket) {
  return specs.weightMin.value != null && specs.weightMax.value != null;
}

// A ranking proxy (for example quick handling) cannot verify a physical
// change (lighter weight). Keep the original engine order and report unknown.
export function evidencedChange(
  change: NonNullable<Profile["change"]>[number],
  racket: Racket,
  scores: FeelScores,
  liked: Racket,
  baseline: FeelScores,
) {
  switch (change) {
    case "lighter":
      if (!hasWeightRange(racket) || !hasWeightRange(liked)) return null;
      break;
    case "more_power":
    case "more_control":
      if (!comparable(change === "more_power" ? "power" : "control", racket, liked)) return null;
      break;
    case "more_grip":
      if (!comparable("grip", racket, liked)) return null;
      break;
    case "softer":
      if (!scores.touch || !baseline.touch || !comparable("comfort", racket, liked)) return null;
      break;
    case "cheaper":
      break; // movesToward already requires both prices.
    default:
      return null;
  }
  return movesToward(change, racket, scores, liked, baseline);
}

// The engine exposes explanations as plain sentences. Guard the comparison
// claims at this boundary, retaining the original caveats, sources and advice.
const claims: Record<Axis, RegExp> = {
  power: /^(More power on paper|Less free power|Not more powerful)/,
  control: /^(More control on paper|Less forgiving|Not more controlled)/,
  manoeuvrability: /^(Quicker in the hand|Slower in the hand)/,
  comfort: /^(Softer and kinder|Firmer on the arm|Soft enough|Not softer)/,
  grip: /^(Rougher face|Smoother face|No more grip)/,
};

export function evidencedNotes(
  { racket, reasons, tradeoffs }: Pick,
  liked?: Racket,
) {
  const missing = AXES.filter((axis) => !comparable(axis, racket, liked));
  function present(text: string): string[] {
    if (missing.some((axis) => claims[axis].test(text))) return [];
    if (text.startsWith("Matches what you asked for") && missing.some((axis) =>
      text.includes(axis === "manoeuvrability" ? "handling" : axis)
    )) return [];
    if (/^(Softer and kinder|Not softer)/.test(text) && (!liked || !touchOf(racket) || !touchOf(liked))) return [];
    if (text.startsWith("Not lighter") && (!hasWeightRange(racket) || !liked || !hasWeightRange(liked))) return [];
    if (text.startsWith("Diamond with the weight up top") && racket.specs.balance.value !== "high") {
      return ["The diamond shape favours power on smashes."];
    }
    if (text.startsWith("Touch:") && !racket.specs.statedFeel.value && !racket.specs.face.value) {
      return [`Estimated touch from the core is ${touchOf(racket)}.`];
    }
    // The grip score also includes touch. A higher score alone cannot
    // establish that the face has a rougher finish.
    if (text.startsWith("Rougher face")) return ["Higher estimated spin grip than yours."];
    if (text.startsWith("Smoother face")) return ["Less estimated spin grip than your target."];
    return [text];
  }
  const benefits = reasons.flatMap(present);
  const drawbacks = tradeoffs.flatMap(present);
  return {
    reasons: benefits.length ? benefits : ["Matches your filters."],
    tradeoffs: drawbacks.length ? drawbacks : ["Too few published specs to confirm the difference."],
  };
}
