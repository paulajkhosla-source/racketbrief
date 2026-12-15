"use client";

import { useState } from "react";
import { AXES, type Axis } from "@engine/engine";
import styles from "./ResultsView.module.css";

const labels: Record<Axis, string> = {
  power: "Power",
  control: "Control",
  manoeuvrability: "Handling",
  comfort: "Comfort",
  grip: "Spin grip",
};

type Scores = Partial<Record<Axis, number>>;

function point(index: number, value: number) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / AXES.length;
  const r = value * 16;
  return { x: 148 + r * Math.cos(angle), y: 111 + r * Math.sin(angle) };
}

function series(values: Scores | number) {
  return AXES.map((axis, i) => {
    const value = typeof values === "number" ? values : values[axis];
    if (value === undefined) return null;
    const { x, y } = point(i, value);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
}

// Missing evidence leaves a break in the series. Never plot a default.
function Trace({ values, colour, dash }: { values: Scores; colour: string; dash?: string }) {
  const points = series(values);
  if (points.every((p) => p !== null)) {
    return <polygon points={points.join(" ")} fill={colour} fillOpacity=".14" stroke={colour}
      strokeWidth="2.5" strokeDasharray={dash} />;
  }
  return points.map((p, i) => {
    if (!p) return null;
    const next = points[(i + 1) % points.length];
    return <g key={i}>
      <circle transform={`translate(${p})`} r="3.5" fill={colour} />
      {next && <polyline points={`${p} ${next}`} stroke={colour} strokeWidth="2.5" strokeDasharray={dash} />}
    </g>;
  });
}

export function ScoreBars({ scores, target }: { scores: Scores; target: Scores }) {
  if (!Object.keys(scores).length) return <p>Too few published specs to estimate feel.</p>;
  return (
    <div className={styles.bars}>
      <p>Estimated feel /5 <span>┃ Your target</span></p>
      <dl>
        {AXES.map((axis) => {
          const score = scores[axis];
          if (score == null) return null;
          const goal = target[axis];
          const difference = goal == null ? null : Math.round((score - goal) * 10) / 10;
          return (
            <div key={axis}>
              <dt>{labels[axis]}</dt>
              <dd>
                <span aria-hidden className={styles.track}>
                  <span style={{ width: `${score * 20}%` }} />
                  {goal != null && <i style={{ left: `${goal * 20}%` }} />}
                </span>
                <strong>{score}</strong>
                {goal != null && <span className="sr-only">Target {goal}. Difference </span>}
                <span>{difference == null ? null : difference === 0 ? "Exact" : difference > 0 ? `+${difference}` : difference}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function TargetRadarOverlay({ target, picks, liked }: {
  target: Scores;
  picks: { entry: { id: string; model: string; brand: string }; scores: Scores }[];
  liked: { scores: Scores; label: string } | null;
}) {
  const [choice, setChoice] = useState(0);
  const index = picks[choice] ? choice : 0;
  const pick = picks[index];
  if (!pick) return null;
  return (
    <section aria-label="Target feel radar comparison" className={`no-print ${styles.radar}`}>
      <div>
        <h2 aria-live="polite">Your target vs Pick #{index + 1}</h2>
        <p>{pick.entry.brand} {pick.entry.model}</p>
        <div role="group" aria-label="Choose pick to overlay">
          {picks.map(({ entry }, i) => (
            <button type="button" key={entry.id} aria-pressed={i === index} onClick={() => setChoice(i)}
              aria-label={`#${i + 1} ${entry.brand} ${entry.model}`}>#{i + 1}</button>
          ))}
        </div>
      </div>
      <div>
        <svg viewBox="0 0 296 218" width="296" height="218" role="img"
          aria-label={`Estimated feel of ${pick.entry.brand} ${pick.entry.model} against your target`}>
          {[1, 2, 3, 4, 5].map((n) =>
            <polygon key={n} points={series(n).join(" ")} fill="none" stroke="#95b9e4" strokeOpacity=".34" />)}
          {AXES.map((axis, i) => {
            const edge = point(i, 5);
            return (
              <g key={axis}>
                <line x1="148" y1="111" x2={edge.x} y2={edge.y} stroke="#95b9e4" strokeOpacity=".34" />
                <text {...point(i, 6.85)} y={point(i, 6.4).y + 5} textAnchor="middle"
                  fontSize="13" fontWeight="650" fill="white">{labels[axis]}</text>
              </g>
            );
          })}
          {liked && <Trace values={liked.scores} colour="#ffbc93" dash="2 3" />}
          <Trace values={target} colour="#92d9ff" dash="6 4" />
          <Trace values={pick.scores} colour="#ccff33" />
        </svg>
        <div className={styles.legend}>
          <span>Pick #{index + 1}</span>
          <span>Your target</span>
          {liked && <span>{liked.label}</span>}
        </div>
      </div>
      <div>
        <ScoreBars scores={pick.scores} target={target} />
        <details className="rb-details">
          <summary>Exact scores</summary>
          <table>
            <thead><tr><th>Feel</th><th>Pick</th><th>Target</th>{liked && <th>Yours</th>}</tr></thead>
            <tbody>{AXES.map((axis) => (
              <tr key={axis}><th>{labels[axis]}</th><td>{pick.scores[axis]}</td>
                <td>{target[axis]}</td>{liked && <td>{liked.scores[axis]}</td>}</tr>
            ))}</tbody>
          </table>
          <p>Missing specs leave gaps. The ranking uses neutral starting values for missing inputs.</p>
        </details>
      </div>
    </section>
  );
}
