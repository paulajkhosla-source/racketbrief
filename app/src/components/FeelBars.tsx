"use client";

import React from "react";
import { motion } from "motion/react";
import type { Axis } from "@engine/engine";
import { AXES } from "@engine/engine";
import { AXIS_LABEL } from "@/lib/format";

interface FeelBarsProps {
  scores: Record<Axis, number>;
  target?: Record<Axis, number>;
  compact?: boolean;
}

const AXIS_TONE: Record<Axis, string> = {
  power: "bg-gradient-to-r from-[#2563EB] to-[#60A5FA] dark:from-[#38BDF8] dark:to-[#CCFF33]",
  control: "bg-gradient-to-r from-[#0F766E] to-[#14B8A6] dark:from-[#34D399] dark:to-[#6EE7B7]",
  manoeuvrability: "bg-gradient-to-r from-[#4F46E5] to-[#818CF8] dark:from-[#818CF8] dark:to-[#C4B5FD]",
  comfort: "bg-gradient-to-r from-[#16A34A] to-[#84CC16] dark:from-[#84CC16] dark:to-[#CCFF33]",
  grip: "bg-gradient-to-r from-[#D97706] to-[#F59E0B] dark:from-[#F59E0B] dark:to-[#FDE047]",
};

export function FeelBars({ scores, target, compact = false }: FeelBarsProps) {
  return (
    <div className={compact ? "space-y-2" : "space-y-2.5"}>
      {AXES.map((axis, i) => {
        const val = scores[axis];
        const pct = Math.max(8, Math.min(100, (val / 5) * 100));
        const targetPct = target ? Math.max(4, Math.min(98, (target[axis] / 5) * 100)) : null;

        return (
          <div key={axis} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink-muted)]">{AXIS_LABEL[axis]}</span>
              <span className="font-mono-num font-semibold text-[var(--ink)]">
                {val.toFixed(1).replace(/\.0$/, "")}
                <span className="text-[var(--ink-faint)] font-normal">/5</span>
              </span>
            </div>
            <div className="relative h-2 w-full overflow-visible rounded-full bg-[var(--bg-subtle)]">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${pct}%` }}
                viewport={{ once: true, amount: "some" }}
                transition={{
                  type: "spring",
                  stiffness: 180,
                  damping: 24,
                  delay: i * 0.04,
                }}
                className={`h-full rounded-full ${AXIS_TONE[axis]}`}
              />
              {targetPct != null && (
                <span
                  title={`Your target: ${target![axis]}/5`}
                  style={{ left: `${targetPct}%` }}
                  className="absolute top-1/2 h-3.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--ink)] ring-2 ring-[var(--bg-elevated)]"
                />
              )}
            </div>
          </div>
        );
      })}
      {target && (
        <p className="pt-0.5 text-[11px] text-[var(--ink-faint)] flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-1 rounded-full bg-[var(--ink)]" aria-hidden="true" />
          Vertical tick marks your target from the quiz.
        </p>
      )}
    </div>
  );
}
