"use client";

import React, { useId, useState } from "react";
import { motion } from "motion/react";

export function FitDots({
  fit,
  label = true,
}: {
  fit: number;
  label?: boolean;
}) {
  const clamped = Math.max(1, Math.min(5, Math.round(fit)));
  const [open, setOpen] = useState(false);
  const tipId = useId();

  return (
    <div
      className="relative inline-flex items-center gap-2"
      aria-label={`Fit: ${clamped} out of 5`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {label && (
        <span className="text-xs font-semibold text-[var(--ink-muted)]">Fit</span>
      )}
      <div className="flex items-center gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = n <= clamped;
          return (
            <motion.span
              key={n}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: n * 0.05, type: "spring", stiffness: 450, damping: 24 }}
              className={`h-2.5 w-2.5 rounded-full ${
                active
                  ? "bg-[var(--volt)] ring-1 ring-[var(--volt-ink)]/25 dark:ring-0"
                  : "bg-[var(--bg-subtle)] border border-[var(--border-strong)]"
              }`}
            />
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-describedby={open ? tipId : undefined}
        className="font-mono-num text-xs font-semibold text-[var(--ink)] cursor-pointer"
        title="Absolute fit against your quiz target (1–5)"
      >
        {clamped}/5
      </button>

      {open && (
        <span
          id={tipId}
          role="tooltip"
          className="absolute bottom-full right-0 z-50 mb-2 w-60 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-2.5 text-left text-[11px] leading-relaxed text-[var(--ink-muted)] shadow-[var(--shadow-float)]"
        >
          <strong className="text-[var(--ink)]">Absolute Fit ({clamped}/5):</strong> measured from
          mean distance to your target across all 5 feel axes (minus 1 dot if spec confidence is
          low).
        </span>
      )}
    </div>
  );
}
