import type { Racket } from "@engine/types";
import { Weight, Layers3, Scale } from "lucide-react";
import { racketGeometry } from "@/components/RacketVisual";
import { AXIS_LABEL, CORE_LABEL, SHAPE_LABEL, formatWeight } from "@/lib/format";
import type { AxisBreakdown } from "@/lib/feelBreakdown";
import styles from "./detail.module.css";

const balance = { low: "Low", medium: "Even", mid_high: "Mid-high", high: "High" };

export function SpecStrip({ specs: s }: { specs: Racket["specs"] }) {
  const shape = s.shape.value;
  const core = s.core.value;
  const lo = s.weightMin.value;
  const hi = s.weightMax.value;
  return (
    <dl aria-label="Key specifications" className={styles.strip}>
      {shape && (
        <div>
          <dt>
            <svg aria-hidden="true" viewBox="0 0 180 190">
              <path d={racketGeometry(shape).paths.outer} fill="none" stroke="currentColor" strokeWidth="13" />
              <path d="M69 64h.1M111 64h.1M69 105h.1M111 105h.1" stroke="currentColor" strokeLinecap="round" strokeWidth="18" />
            </svg>
            Shape
          </dt>
          <dd>{SHAPE_LABEL[shape]}</dd>
        </div>
      )}
      {s.balance.value && (
        <div>
          <dt><Scale aria-hidden />Balance</dt>
          <dd>{balance[s.balance.value]}</dd>
        </div>
      )}
      {(lo != null || hi != null) && (
        <div>
          <dt><Weight aria-hidden />{lo == null ? "Max weight" : hi == null ? "Min weight" : "Weight"}</dt>
          <dd>{formatWeight(lo, hi)}</dd>
        </div>
      )}
      {core && (
        <div>
          <dt><Layers3 aria-hidden />Core</dt>
          <dd>{core === "eva" ? "EVA" : core === "foam" ? "Foam" : CORE_LABEL[core]}</dd>
        </div>
      )}
    </dl>
  );
}

// A neutral starting point in the ranking engine isn't evidence for a bar.
// Require the relevant geometry, surface or material before drawing it.
export function supportedAxes(axes: AxisBreakdown[], s: Racket["specs"]) {
  return axes.filter(({ axis }) => {
    switch (axis) {
      case "power":
      case "control":
        return s.shape.value != null;
      case "manoeuvrability":
        return s.balance.value != null || s.weightMin.value != null || s.weightMax.value != null;
      case "comfort":
        return s.face.value != null || s.core.value != null || s.statedFeel.value != null;
      case "grip":
        return s.surface.value != null;
    }
  });
}

export function FeelProfile({ axes }: { axes: AxisBreakdown[] }) {
  if (!axes.length) return <p className="my-4 text-sm">Too few published specs to show scores.</p>;
  return (
    <dl className={styles.scores}>
      {axes.map(({ axis, finalScore }) => (
        <div key={axis}>
          <dt>{AXIS_LABEL[axis]}</dt>
          <dd>
            <span aria-hidden="true" className={styles.track}>
              <span style={{ width: `${finalScore * 20}%` }} />
            </span>
            <span>{finalScore}<small>/5</small></span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
