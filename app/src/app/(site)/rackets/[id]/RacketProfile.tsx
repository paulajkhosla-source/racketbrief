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
          <dt title="Shape">
            <svg aria-hidden="true" viewBox="0 0 180 190">
              <path d={racketGeometry(shape).paths.outer} fill="none" stroke="currentColor" strokeWidth="13" />
              <path d="M69 64h.1M111 64h.1M69 105h.1M111 105h.1" stroke="currentColor" strokeLinecap="round" strokeWidth="18" />
            </svg>
            <span className="sr-only">Shape</span>
          </dt>
          <dd>{SHAPE_LABEL[shape]}</dd>
        </div>
      )}
      {s.balance.value && (
        <div>
          <dt title="Balance"><Scale aria-hidden /><span className="sr-only">Balance</span></dt>
          <dd>{balance[s.balance.value]}</dd>
        </div>
      )}
      {(lo != null || hi != null) && (
        <div>
          <dt title="Weight"><Weight aria-hidden />{lo == null ? "Max weight" : hi == null ? "Min weight" : <span className="sr-only">Weight</span>}</dt>
          <dd>{formatWeight(lo, hi)}</dd>
        </div>
      )}
      {core && (
        <div>
          <dt title="Core"><Layers3 aria-hidden /><span className="sr-only">Core</span></dt>
          <dd>{core === "eva" ? "EVA" : core === "foam" ? "Foam" : CORE_LABEL[core]}</dd>
        </div>
      )}
    </dl>
  );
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
