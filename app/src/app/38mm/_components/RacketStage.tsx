"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "../38mm.module.css";

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * The static SVG poster (children) is server-rendered and carries first paint.
 * Three.js is fetched only after the page has loaded and gone idle, and never under reduced motion,
 * Save-Data or without WebGL. The poster stays in the DOM; it only fades once the live model has drawn.
 */
export function RacketStage({ children }: { children: React.ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (reduced || saveData || !webglAvailable()) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    const boot = async () => {
      const { createRacketScene } = await import("./racketScene");
      if (cancelled) return;
      let scene: ReturnType<typeof createRacketScene>;
      try {
        scene = createRacketScene(canvas, { animate: false });
      } catch {
        return; // WebGL context failed: keep the poster
      }
      const size = () => scene.resize(stage.clientWidth, stage.clientHeight);
      const onScroll = () => {
        const r = stage.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * 0.9) + 0.0));
        scene.setProgress(p);
      };
      const ro = new ResizeObserver(size);
      ro.observe(stage);
      window.addEventListener("scroll", onScroll, { passive: true });
      size();
      onScroll();
      requestAnimationFrame(() => {
        if (!cancelled) setLive(true);
      });
      cleanup = () => {
        ro.disconnect();
        window.removeEventListener("scroll", onScroll);
        scene.dispose();
      };
    };

    const kick = () => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
      if (w.requestIdleCallback) w.requestIdleCallback(() => void boot(), { timeout: 2500 });
      else setTimeout(() => void boot(), 1200);
    };
    if (document.readyState === "complete") kick();
    else window.addEventListener("load", kick, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", kick);
      cleanup?.();
    };
  }, []);

  return (
    <div ref={stageRef} className={styles.stage} data-live={live ? "true" : "false"} data-testid="r38-stage">
      <div className={styles.poster} aria-hidden="true">
        {children}
      </div>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    </div>
  );
}
