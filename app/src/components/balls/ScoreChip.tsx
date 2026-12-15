import { ExternalLink } from "lucide-react";
import type { BallScore } from "@engine/balls";
import { SCORE_CONFIDENCE_LABEL } from "@/lib/ballView";
import styles from "./balls.module.css";

/** Three discrete speed tiers and a continuous grade out of ten. Never draw a missing score. */
export function ScoreChip({ name, score, testId, compact = false }: {
  name: "Speed" | "Longevity";
  score: BallScore;
  testId?: string;
  compact?: boolean;
}) {
  return (
    <div data-testid={testId} className={styles.score}>
      <div className={styles.scoreHead}>
        {!compact && <span>{name}</span>}
        <strong>{score.label}</strong>
      </div>
      {score.value != null && (
        <div aria-hidden="true" className={styles.track} data-speed={name === "Speed"}>
          <div style={{ width: `${100 * score.value / (name === "Speed" ? 3 : 10)}%` }} />
        </div>
      )}
      <details className="rb-details">
        <summary>
          {score.confidence ? SCORE_CONFIDENCE_LABEL[score.confidence] : "Why?"}
          <span className="sr-only"> · {name} evidence</span>
        </summary>
        <p>
          {score.basis}
          {score.url && (
            <>{" "}<a href={score.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-1 font-semibold text-[var(--accent)] underline">
              Source <ExternalLink size={12} aria-hidden="true" />
            </a></>
          )}
        </p>
      </details>
      {score.note && <p className="text-[var(--amber)]">{score.note}</p>}
    </div>
  );
}
