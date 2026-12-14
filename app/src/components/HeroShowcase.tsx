"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight } from "lucide-react";
import type { SlimRacket } from "@/lib/slim";
import { formatPriceGbp, SHAPE_LABEL } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";

export function HeroShowcase({
  showcase,
  checkedDate,
}: {
  showcase: SlimRacket[];
  checkedDate: string;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  // Render the same still controls on the server and during hydration.
  const [prefersReduced, setPrefersReduced] = useState(true);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const smoothX = useSpring(px, { stiffness: 90, damping: 20 });
  const smoothY = useSpring(py, { stiffness: 90, damping: 20 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [8, -8]);
  const shiftX = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const shiftY = useTransform(smoothY, [-0.5, 0.5], [-6, 6]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== "mouse" || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  const active = showcase[activeIdx] ?? showcase[0];
  if (!active) return null;

  const fanRotations = [-6, 0, 6];

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex flex-col items-center"
    >
      {/* Large hero racket stage with soft volt glow & slow parallax/tilt */}
      <div className="relative flex w-full flex-col items-center justify-center rounded-3xl rb-glass px-5 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5 shadow-[var(--shadow-float)]">
        {/* Ambient volt + court-blue aura glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(196,248,42,0.28)_0%,rgba(56,189,248,0.14)_45%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(204,255,51,0.24)_0%,rgba(56,189,248,0.16)_45%,transparent_72%)] sm:h-72 sm:w-72"
        />

        <div className="relative z-10 flex w-full items-center gap-1.5 text-[11px] font-semibold text-[var(--ink)]">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--volt)]" aria-hidden="true" />
          <span>
            UK prices, updated <span className="font-mono-num">{checkedDate}</span>
          </span>
        </div>

        {/* Floating large hero product photo */}
        <div className="relative z-10 my-3 flex h-[220px] sm:h-[300px] w-full items-center justify-center">
          <motion.div
            className="motion-reduce:transform-none!"
            style={
              prefersReduced
                ? undefined
                : {
                    rotateX,
                    rotateY,
                    x: shiftX,
                    y: shiftY,
                    transformPerspective: 1000,
                  }
            }
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.id}
                initial={prefersReduced ? false : { opacity: 0, scale: 0.94, rotate: -4 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, scale: 0.94, rotate: 4 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
              >
                <Link
                  href={`/rackets/${active.id}`}
                  aria-label={`View ${active.brand} ${active.model}`}
                  className="block"
                >
                  <RacketPhoto
                    brand={active.brand}
                    model={active.model}
                    year={active.year}
                    photo={active.photo}
                    variant="hero"
                    priority
                    className="shadow-[0_18px_40px_-16px_rgba(10,22,40,0.25)] dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.75)]"
                  />
                </Link>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Active racket caption strip */}
        <div className="relative z-10 flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/88 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-faint)]">
              {active.brand} {active.year ?? ""} ·{" "}
              {active.shape ? SHAPE_LABEL[active.shape] : "Shape not published"}
            </div>
            <Link
              href={`/rackets/${active.id}`}
              className="block truncate font-display text-sm font-extrabold text-[var(--ink)] hover:text-[var(--accent)] sm:text-base"
            >
              {active.model}
            </Link>
          </div>
          <Link
            href={`/rackets/${active.id}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--bg-subtle)] px-2.5 py-1.5 font-mono-num text-xs font-bold text-[var(--emerald)] hover:bg-[var(--volt)] hover:text-[var(--volt-ink)] transition"
          >
            {formatPriceGbp(active.bestPriceGbp)}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Fanned 3-card interactive stack below */}
        <div
          role="group"
          aria-label="Featured UK rackets"
          className="relative z-10 mt-4 flex w-full items-center justify-center gap-2 sm:gap-3 pt-1"
        >
          {showcase.map((r, i) => {
            const isActive = i === activeIdx;
            const fanDeg = fanRotations[i] ?? 0;
            return (
              <motion.button
                key={r.id}
                type="button"
                aria-pressed={isActive}
                onMouseEnter={() => setActiveIdx(i)}
                onFocus={() => setActiveIdx(i)}
                onClick={() => setActiveIdx(i)}
                animate={
                  prefersReduced
                    ? undefined
                    : {
                        rotate: isActive ? 0 : fanDeg,
                        y: isActive ? -6 : 2,
                        scale: isActive ? 1.04 : 0.96,
                      }
                }
                whileHover={prefersReduced ? undefined : { y: -8, rotate: 0, scale: 1.05 }}
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                transition={{ type: "spring", stiffness: 320, damping: 24 }}
                className={`relative flex min-w-0 flex-1 flex-col items-center rounded-2xl border p-2 sm:p-2.5 text-center transition-colors cursor-pointer motion-reduce:transform-none! ${
                  isActive
                    ? "z-20 border-[var(--volt)] bg-[var(--bg-elevated)] shadow-[0_8px_24px_-8px_rgba(196,248,42,0.35)]"
                    : "z-10 border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--ink-muted)]"
                }`}
              >
                <RacketPhoto
                  brand={r.brand}
                  model={r.model}
                  year={r.year}
                  photo={r.photo}
                  variant="sm"
                  hoverLift={false}
                  className="h-12 w-12 sm:h-14 sm:w-14"
                />
                <span className="mt-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--ink-faint)] truncate max-w-full">
                  {r.brand}
                </span>
                <span className="line-clamp-1 max-w-full text-[11px] font-semibold text-[var(--ink)]">
                  {r.model}
                </span>
                <span className="font-mono-num text-[10px] font-bold text-[var(--emerald)]">
                  {formatPriceGbp(r.bestPriceGbp)}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
