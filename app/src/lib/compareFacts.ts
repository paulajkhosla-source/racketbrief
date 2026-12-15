// Factual head-to-head differences, written only where BOTH rackets publish the field. Pure, no guessing.
import type { Racket } from "../../../engine/types";
import { feel, weightMid } from "../../../engine/feel";
import { AXES, bestPrice } from "../../../engine/engine";
import { supportsAxis } from "./supportedAxes";

const SHAPE = { round: "round", teardrop: "teardrop", hybrid: "hybrid", diamond: "diamond" } as const;
const BAL = { low: "low", medium: "even", mid_high: "mid-high", high: "high" } as const;
const AXIS: Record<string, string> = { power: "power", control: "control", manoeuvrability: "manoeuvrability", comfort: "arm comfort", grip: "spin grip" };
const money = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? `£${Math.round(n)}` : `£${n.toFixed(2)}`);
const nm = (r: Racket) => `${r.brand} ${r.model}`;

export function compareFacts(a: Racket, b: Racket): string[] {
  const out: string[] = [];
  const pa = bestPrice(a)?.priceGbp, pb = bestPrice(b)?.priceGbp;
  if (pa != null && pb != null) {
    if (Math.abs(pa - pb) < 1) out.push(`Both cost about ${money(pa)} at the best UK in-stock price.`);
    else { const [lo, hi] = pa < pb ? [a, b] : [b, a]; out.push(`${nm(lo)} is ${money(Math.abs(pa - pb))} cheaper at the best UK in-stock price (${money(Math.min(pa, pb))} vs ${money(Math.max(pa, pb))}).`); }
  }
  const sa = a.specs.shape.value, sb = b.specs.shape.value;
  if (sa && sb) out.push(sa === sb ? `Both are ${SHAPE[sa]} shapes.` : `${nm(a)} is a ${SHAPE[sa]} shape; ${nm(b)} is ${SHAPE[sb]}.`);
  const ba = a.specs.balance.value, bb = b.specs.balance.value;
  if (ba && bb) out.push(ba === bb ? `Both have ${BAL[ba]} balance.` : `${nm(a)} has ${BAL[ba]} balance; ${nm(b)} has ${BAL[bb]}.`);
  const wa = weightMid(a), wb = weightMid(b);
  // A single bound can be displayed, but it isn't a midpoint.
  if (wa != null && wb != null && [a, b].every((r) => r.specs.weightMin.value != null && r.specs.weightMax.value != null)) {
    if (Math.abs(wa - wb) < 3) out.push(`Their published weights are about the same (${wa}g vs ${wb}g midpoint).`);
    else { const [lo, hi] = wa < wb ? [a, b] : [b, a]; out.push(`${nm(lo)} is about ${Math.round(Math.abs(wa - wb))}g lighter on published weight.`); }
  }
  const fa = feel(a), fb = feel(b);
  if (fa.touch && fb.touch && fa.touch !== fb.touch) out.push(`${nm(a)} has a ${fa.touch} touch; ${nm(b)} has a ${fb.touch} touch.`);
  const gaps = AXES
    .filter((k) => supportsAxis(k, a.specs) && supportsAxis(k, b.specs))
    .map((k) => ({ k, d: fa[k] - fb[k] }))
    .filter((x) => Math.abs(x.d) >= 1)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))
    .slice(0, 2);
  for (const g of gaps) {
    const [hi, lo, fh, fl] = g.d > 0 ? [a, b, fa, fb] : [b, a, fb, fa];
    out.push(`${nm(hi)} scores higher for ${AXIS[g.k]} (${fh[g.k]} vs ${fl[g.k]} out of 5, estimated from published specs).`);
  }
  return out;
}
