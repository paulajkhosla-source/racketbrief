import type { Racket } from "@engine/types";
import { RULES, feel, touchOf, weightMid } from "@engine/feel";
import type { Axis } from "@engine/engine";
import { BALANCE_LABEL, CORE_LABEL, FACE_LABEL, SHAPE_LABEL, SURFACE_LABEL } from "./format";

export interface RuleContribution {
  label: string;
  delta: number;
  note?: string;
}

export interface AxisBreakdown {
  axis: Axis;
  finalScore: number;
  rawTotal: number;
  contributions: RuleContribution[];
}

export function getFeelBreakdown(r: Racket): {
  axes: AxisBreakdown[];
  touchReason: string;
} {
  const s = r.specs;
  const f = feel(r);
  const sh = s.shape.value;
  const ba = s.balance.value;
  const fa = s.face.value;
  const co = s.core.value;
  const su = s.surface.value;
  const wm = weightMid(r);
  const touch = touchOf(r);

  // Power
  const powerC: RuleContribution[] = [];
  powerC.push(
    sh
      ? { label: `Shape: ${SHAPE_LABEL[sh]}`, delta: RULES.power.shape[sh] }
      : { label: "Shape not published (neutral start)", delta: 3 }
  );
  if (ba) powerC.push({ label: `Balance: ${BALANCE_LABEL[ba]}`, delta: RULES.power.balance[ba] });
  if (fa) powerC.push({ label: `Face: ${FACE_LABEL[fa]}`, delta: RULES.power.face[fa] });
  if (co) powerC.push({ label: `Core: ${CORE_LABEL[co]}`, delta: RULES.power.core[co] });

  // Control
  const controlC: RuleContribution[] = [];
  controlC.push(
    sh
      ? { label: `Shape: ${SHAPE_LABEL[sh]}`, delta: RULES.control.shape[sh] }
      : { label: "Shape not published (neutral start)", delta: 3 }
  );
  if (ba) controlC.push({ label: `Balance: ${BALANCE_LABEL[ba]}`, delta: RULES.control.balance[ba] });
  if (co) controlC.push({ label: `Core: ${CORE_LABEL[co]}`, delta: RULES.control.core[co] });

  // Manoeuvrability
  const manC: RuleContribution[] = [{ label: "Base score", delta: RULES.manoeuvrability.base }];
  if (ba) manC.push({ label: `Balance: ${BALANCE_LABEL[ba]}`, delta: RULES.manoeuvrability.balance[ba] });
  if (wm != null) {
    for (const [lo, hi, d] of RULES.manoeuvrability.weight) {
      if (wm >= lo && wm < hi) {
        const band = hi >= 999 ? `${lo}g+` : lo === 0 ? `under ${hi}g` : `${lo}–${hi}g`;
        manC.push({ label: `Midpoint weight ${Math.round(wm)}g (${band})`, delta: d });
      }
    }
  } else {
    manC.push({ label: "Weight not published", delta: 0, note: "Neutral (0)" });
  }

  // Comfort
  const comfortC: RuleContribution[] = [{ label: "Base score", delta: RULES.comfort.base }];
  if (fa) comfortC.push({ label: `Face: ${FACE_LABEL[fa]}`, delta: RULES.comfort.face[fa] });
  if (co) comfortC.push({ label: `Core: ${CORE_LABEL[co]}`, delta: RULES.comfort.core[co] });
  if (ba) comfortC.push({ label: `Balance: ${BALANCE_LABEL[ba]}`, delta: RULES.comfort.balance[ba] });
  if (s.statedFeel.value) {
    comfortC.push({
      label: `Stated touch: ${s.statedFeel.value}`,
      delta: RULES.comfort.statedFeel[s.statedFeel.value],
    });
  }

  // Grip
  const gripC: RuleContribution[] = [];
  gripC.push(
    su
      ? { label: `Surface: ${SURFACE_LABEL[su]}`, delta: RULES.grip.surface[su] }
      : { label: "Surface not published (neutral guess)", delta: 2.5 }
  );
  if (touch === "firm") {
    gripC.push({ label: "Firm touch bonus", delta: RULES.grip.firmTouchBonus });
  }

  const sum = (list: RuleContribution[]) =>
    Math.round(list.reduce((acc, item) => acc + item.delta, 0) * 100) / 100;

  let touchReason = "Core not published, so touch cannot be worked out.";
  if (s.statedFeel.value) {
    touchReason = `Directly stated as "${s.statedFeel.value}" by ${s.statedFeel.source ?? "source"}.`;
  } else if (co) {
    const corePts = RULES.touch.core[co];
    const facePts = fa ? RULES.touch.face[fa] : 0;
    const total = corePts + facePts;
    const hardnessNote =
      co === "eva" || co === "foam"
        ? " (core hardness not stated, so core contributes 0 and touch comes from face alone)"
        : "";
    touchReason = `Core ${CORE_LABEL[co]} (${corePts >= 0 ? `+${corePts}` : corePts})${
      fa ? ` + Face ${FACE_LABEL[fa]} (${facePts >= 0 ? `+${facePts}` : facePts})` : ""
    } = ${total >= 0 ? `+${total}` : total} → ${touch} (≤ -1 soft, ≥ +1.5 firm, otherwise medium)${hardnessNote}.`;
  }

  return {
    axes: [
      { axis: "power", finalScore: f.power, rawTotal: sum(powerC), contributions: powerC },
      { axis: "control", finalScore: f.control, rawTotal: sum(controlC), contributions: controlC },
      { axis: "manoeuvrability", finalScore: f.manoeuvrability, rawTotal: sum(manC), contributions: manC },
      { axis: "comfort", finalScore: f.comfort, rawTotal: sum(comfortC), contributions: comfortC },
      { axis: "grip", finalScore: f.grip, rawTotal: sum(gripC), contributions: gripC },
    ],
    touchReason,
  };
}
