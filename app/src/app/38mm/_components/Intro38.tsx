"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "../38mm.module.css";
import { HEAD_PATHS, HANDLE_PATH, SHAPE_ORDER } from "../_lib/shapes";
import { INTRO_KEY, INTRO_MS, shouldPlayIntro } from "../_lib/specs";

/**
 * First-visit intro. Client-only: the server HTML never contains it, so crawlers and the first paint see the page.
 * The page underneath is fully rendered and never hidden; this is a fixed overlay that removes itself.
 */
export function Intro38({ racketCount }: { racketCount: number }) {
  const [show, setShow] = useState(false);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = window.localStorage.getItem(INTRO_KEY) === "1";
    } catch {
      seen = true; // storage blocked: don't risk replaying on every visit
    }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!shouldPlayIntro({ seen, reducedMotion })) return;
    const start = () => {
      try {
        window.localStorage.setItem(INTRO_KEY, "1");
      } catch {
        return; // can't remember it was seen, so don't play it at all
      }
      setShow(true);
    };
    // A background tab shouldn't use up the one-time intro unseen.
    if (document.visibilityState === "visible") {
      start();
      return;
    }
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      start();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const close = useCallback(() => {
    setShow(false);
    // Hand focus to the page heading rather than dropping it on <body>.
    window.requestAnimationFrame(() => document.getElementById("r38-h1")?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!show) return;
    skipRef.current?.focus({ preventScroll: true });
    const done = window.setTimeout(close, INTRO_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        // Skip is the only control in the overlay; keep focus on it while it's open.
        e.preventDefault();
        skipRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(done);
      window.removeEventListener("keydown", onKey);
    };
  }, [show, close]);

  if (!show) return null;

  return (
    <div className={styles.intro} data-testid="r38-intro" role="dialog" aria-modal="true" aria-label="Intro">
      <p className={styles.srOnly}>RacketBrief: {racketCount} UK rackets. Rules choose. No brand pays. In plain English.</p>
      <button ref={skipRef} type="button" className={styles.skip} onClick={close} data-testid="r38-skip">
        Skip intro
      </button>
      <div className={styles.iRig} aria-hidden="true">
        <svg viewBox="-20 -10 440 1000" className={styles.iSvg}>
          <path d={HEAD_PATHS.teardrop} className={styles.iFill} />
          {SHAPE_ORDER.map((s, i) => (
            <path key={s} d={HEAD_PATHS[s]} className={styles.iShape} style={{ animationDelay: `${2.4 + i * 0.32}s` }} />
          ))}
          <path d={HEAD_PATHS.teardrop} className={styles.iTrace} />
          <path d={HANDLE_PATH} className={styles.iHandle} />
          <g className={styles.iCross}>
            <circle cx="200" cy="250" r="34" />
            <line x1="200" y1="196" x2="200" y2="304" />
            <line x1="146" y1="250" x2="254" y2="250" />
          </g>
        </svg>
      </div>
      <div className={styles.iWords} aria-hidden="true">
        <p className={styles.iMono} style={{ animationDelay: "0s" }}>
          38MM · {racketCount} UK RACKETS
        </p>
        <p className={styles.iLine} style={{ animationDelay: "1.1s" }}>
          Rules choose.
        </p>
        <p className={styles.iLine} style={{ animationDelay: "2.4s" }}>
          No brand pays.
        </p>
        <p className={`${styles.iLine} ${styles.iLast}`} style={{ animationDelay: "3.7s" }}>
          In plain English.
        </p>
      </div>
    </div>
  );
}
