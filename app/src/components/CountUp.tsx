"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

export function CountUp({
  value,
  durationMs = 750,
  className = "",
}: {
  value: number;
  durationMs?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (prefersReduced || hasAnimated.current || value <= 1) {
      setDisplay(value);
      return;
    }
    hasAnimated.current = true;
    const start = performance.now();
    const from = Math.max(0, Math.floor(value * 0.65));
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs, prefersReduced, value]);

  return <span className={`font-mono-num ${className}`}>{display}</span>;
}
