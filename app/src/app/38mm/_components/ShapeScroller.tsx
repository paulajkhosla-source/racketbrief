"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Shape } from "@engine/types";
import styles from "../38mm.module.css";
import { HEAD_PATHS } from "../_lib/shapes";

export interface ShapeStep {
  shape: Shape;
  label: string;
  tagline: string;
  count: number;
}

/** Sticky outline that changes as each step scrolls past. Without JS every step still reads in order. */
export function ShapeScroller({ steps }: { steps: ShapeStep[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.idx));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className={styles.shapes}>
      <div className={styles.shapeStage} aria-hidden="true">
        <svg viewBox="0 0 400 640" className={styles.shapeSvg}>
          {steps.map((s, i) => (
            <path key={s.shape} d={HEAD_PATHS[s.shape]} className={styles.shapePath} data-on={i === active ? "true" : "false"} />
          ))}
          <line x1="200" y1="0" x2="200" y2="640" className={styles.shapeAxis} />
        </svg>
        <p className={styles.shapeReadout}>{steps[active]?.label.toUpperCase()}</p>
      </div>
      <ol className={styles.shapeSteps}>
        {steps.map((s, i) => (
          <li
            key={s.shape}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-idx={i}
            data-on={i === active ? "true" : "false"}
            className={styles.shapeStep}
          >
            <span className={styles.mono}>0{i + 1}</span>
            <h3>{s.label}</h3>
            <p>{s.tagline}</p>
            <Link href={`/rackets?shape=${s.shape}`} className={styles.textLink}>
              {s.count} {s.label.toLowerCase()} rackets →
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
