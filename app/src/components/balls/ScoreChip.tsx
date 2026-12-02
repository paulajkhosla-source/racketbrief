import React from "react";
import type { BallScore } from "@engine/balls";
import { SCORE_CONFIDENCE_LABEL } from "@/lib/ballView";

/** A score with its confidence; "Not enough data" is shown as such, never as a number. */
export function ScoreChip({ name, score, testId }: { name: string; score: BallScore; testId?: string }) {
  const tone =
    score.value == null
      ? "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
      : score.confidence === "independent"
        ? "bg-[var(--emerald-soft)] text-[var(--emerald)]"
        : score.confidence === "brand"
          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
          : "bg-[var(--amber-soft)] text-[var(--amber)]";
  return (
    <span data-testid={testId} title={score.basis} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>
      <span className="font-medium opacity-80">{name}:</span> {score.label}
      {score.confidence && <span className="font-normal opacity-75">· {SCORE_CONFIDENCE_LABEL[score.confidence]}</span>}
    </span>
  );
}
