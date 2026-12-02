"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AXES, type Axis, type Pick } from "@engine/engine";
import { AXIS_LABEL } from "@/lib/format";

const SHORT_AXIS: Record<Axis, string> = {
  power: "Power",
  control: "Control",
  manoeuvrability: "Handling",
  comfort: "Comfort",
  grip: "Spin grip",
};

function polygonPoints(
  values: Record<Axis, number>,
  cx: number,
  cy: number,
  radius: number
): string {
  return AXES.map((axis, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
    const r = (Math.max(0, Math.min(5, values[axis])) / 5) * radius;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

function pointCoords(axisIdx: number, val: number, cx: number, cy: number, radius: number) {
  const angle = -Math.PI / 2 + (axisIdx * 2 * Math.PI) / AXES.length;
  const r = (Math.max(0, Math.min(5, val)) / 5) * radius;
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  };
}

export function TargetRadarOverlay({
  target,
  picks,
  likedFeel,
  likedLabel,
}: {
  target: Record<Axis, number>;
  picks: Pick[];
  likedFeel?: Record<Axis, number> | null;
  likedLabel?: string | null;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const prefersReduced = useReducedMotion();

  const pick = picks[selectedIdx] ?? picks[0];
  if (!pick) return null;

  const cx = 130;
  const cy = 126;
  const radius = 84;

  const pickScores: Record<Axis, number> = {
    power: pick.feel.power,
    control: pick.feel.control,
    manoeuvrability: pick.feel.manoeuvrability,
    comfort: pick.feel.comfort,
    grip: pick.feel.grip,
  };

  const targetPts = polygonPoints(target, cx, cy, radius);
  const pickPts = polygonPoints(pickScores, cx, cy, radius);
  const likedPts = likedFeel ? polygonPoints(likedFeel, cx, cy, radius) : null;

  return (
    <section
      aria-label="Target feel radar comparison"
      className="no-print rounded-3xl rb-card p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* Left: SVG 5-axis radar */}
        <div className="flex items-center justify-center md:w-[270px] shrink-0">
          <svg
            viewBox="0 0 260 250"
            width={240}
            height={230}
            role="img"
            aria-label={`Radar chart comparing your target feel against ${pick.racket.brand} ${pick.racket.model}`}
            className="overflow-visible select-none"
          >
            {/* Concentric 1..5 grid rings */}
            {[1, 2, 3, 4, 5].map((lvl) => (
              <polygon
                key={lvl}
                points={polygonPoints(
                  { power: lvl, control: lvl, manoeuvrability: lvl, comfort: lvl, grip: lvl },
                  cx,
                  cy,
                  radius
                )}
                fill="none"
                stroke="currentColor"
                strokeOpacity={lvl === 5 ? 0.2 : 0.1}
                strokeWidth={lvl === 5 ? 1.2 : 0.9}
                className="text-slate-400 dark:text-slate-500"
              />
            ))}

            {/* Axis spokes & labels */}
            {AXES.map((axis, i) => {
              const outer = pointCoords(i, 5, cx, cy, radius);
              const labelPos = pointCoords(i, 6.05, cx, cy, radius);
              return (
                <g key={axis}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="currentColor"
                    strokeOpacity={0.14}
                    strokeWidth={1}
                    className="text-slate-400 dark:text-slate-500"
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 3}
                    textAnchor="middle"
                    className="fill-[var(--ink-muted)] text-[10px] font-semibold"
                  >
                    {SHORT_AXIS[axis]}
                  </text>
                </g>
              );
            })}

            {/* Optional Liked Racket baseline polygon */}
            {likedPts && (
              <polygon
                points={likedPts}
                fill="rgba(148,163,184,0.12)"
                stroke="#94A3B8"
                strokeWidth="1.4"
                strokeDasharray="3 3"
              />
            )}

            {/* Your Target polygon */}
            <motion.polygon
              initial={prefersReduced ? false : { opacity: 0, scale: 0.7 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
              points={targetPts}
              fill="rgba(37,99,235,0.12)"
              stroke="var(--accent)"
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />

            {/* Selected Pick polygon */}
            <motion.polygon
              key={pick.racket.id}
              initial={prefersReduced ? false : { opacity: 0.2, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 240, damping: 24 }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
              points={pickPts}
              fill="rgba(196,248,42,0.28)"
              stroke="var(--volt)"
              strokeWidth="2.2"
            />

            {/* Vertices on selected pick */}
            {AXES.map((axis, i) => {
              const p = pointCoords(i, pickScores[axis], cx, cy, radius);
              return (
                <circle
                  key={axis}
                  cx={p.x}
                  cy={p.y}
                  r="3.2"
                  fill="var(--volt)"
                  stroke="var(--volt-ink)"
                  strokeWidth="1"
                />
              );
            })}
          </svg>
        </div>

        {/* Right: Pick selector + legend + exact numeric delta grid */}
        <div className="flex-1 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ink)] sm:text-lg">
                Your target vs Pick #{selectedIdx + 1}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {pick.racket.brand} {pick.racket.model} compared with the engine&apos;s target from
                your answers.
              </p>
            </div>

            <div role="group" aria-label="Choose pick to overlay" className="flex items-center gap-1">
              {picks.map((p, idx) => {
                const active = idx === selectedIdx;
                return (
                  <button
                    key={p.racket.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedIdx(idx)}
                    className={`rounded-lg border px-2.5 py-1 font-mono-num text-xs font-bold transition cursor-pointer ${
                      active
                        ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)]"
                        : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    #{idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--volt)] bg-[var(--volt)]/40" />
              Pick #{selectedIdx + 1} ({pick.racket.brand} {pick.racket.model})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[var(--accent)] bg-[var(--accent)]/15" />
              Your target
            </span>
            {likedLabel && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-slate-400 bg-slate-400/20" />
                Your {likedLabel}
              </span>
            )}
          </div>

          {/* Axis delta readout */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {AXES.map((axis) => {
              const tVal = target[axis];
              const pVal = pickScores[axis];
              const diff = Math.round((pVal - tVal) * 10) / 10;
              return (
                <div
                  key={axis}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-center"
                >
                  <div className="truncate text-[10px] font-medium text-[var(--ink-faint)]">
                    {AXIS_LABEL[axis].split(" ")[0]}
                  </div>
                  <div className="mt-0.5 font-mono-num text-xs font-bold text-[var(--ink)]">
                    {pVal}
                    <span className="font-normal text-[var(--ink-faint)]">/{tVal}</span>
                  </div>
                  <div
                    className={`font-mono-num text-[10px] font-semibold ${
                      Math.abs(diff) <= 0.5
                        ? "text-[var(--emerald)]"
                        : "text-[var(--amber)]"
                    }`}
                  >
                    {diff === 0 ? "exact" : diff > 0 ? `+${diff}` : diff}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
