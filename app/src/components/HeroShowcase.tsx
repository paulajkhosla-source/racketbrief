"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SlimRacket } from "@/lib/slim";
import { formatPriceGbp, SHAPE_LABEL } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";

type DailyRacket = Pick<SlimRacket, "id" | "brand" | "model" | "year" | "shape" | "bestPriceGbp" | "photo">;

export function HeroShowcase({
  showcase,
  checkedDate,
}: {
  showcase: DailyRacket[];
  checkedDate: string;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);

  // Native lazy loading can fetch the entire deck during the first paint.
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: "240px" });
    observer.observe(stageRef.current!);
    return () => observer.disconnect();
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--tilt",
      `perspective(1000px) translate(${16 * x}px, ${12 * y}px) rotateX(${-16 * y}deg) rotateY(${20 * x}deg)`);
  };

  const active = showcase[activeIdx] ?? showcase[0];
  if (!active) return null;

  // Keep the links and exact photo boxes in the HTML, even without JavaScript.
  function photo(r: DailyRacket, large = false) {
    const image = (
      <RacketPhoto
        brand={r.brand}
        model={r.model}
        year={r.year}
        photo={r.photo}
        variant={large ? "hero" : "sm"}
        hoverLift={large}
        className={large ? "shadow-[var(--shadow-float)]" : "h-12! w-12! sm:h-14! sm:w-14!"}
      />
    );
    return nearby ? image : <noscript>{image}</noscript>;
  }

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={(event) => event.currentTarget.style.removeProperty("--tilt")}
      className="relative flex flex-col items-center"
    >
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

        {/* Active daily pick */}
        <div className="relative z-10 my-3 flex h-[220px] sm:h-[300px] w-full items-center justify-center">
          <div className="motion-safe:transform-(--tilt) transition-transform duration-300 ease-out">
            <Link
              key={active.id}
              href={`/rackets/${active.id}`}
              aria-label={`View ${active.brand} ${active.model}`}
              className="rb-daily-photo block h-56 w-48 sm:h-72 sm:w-64"
            >
              {photo(active, true)}
            </Link>
          </div>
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
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={isActive}
                onMouseEnter={() => setActiveIdx(i)}
                onFocus={() => setActiveIdx(i)}
                onClick={() => setActiveIdx(i)}
                className={`rb-daily-pick relative flex min-w-0 flex-1 flex-col items-center rounded-2xl border p-2 sm:p-2.5 text-center cursor-pointer ${
                  isActive
                    ? "z-20 border-[var(--volt)] bg-[var(--bg-elevated)] shadow-[0_8px_24px_-8px_rgba(196,248,42,0.35)]"
                    : "z-10 border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--ink-muted)]"
                }`}
              >
                <div className="h-12 w-12 sm:h-14 sm:w-14">{photo(r)}</div>
                <span className="mt-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--ink-faint)] truncate max-w-full">
                  {r.brand}
                </span>
                <span className="line-clamp-1 max-w-full text-[11px] font-semibold text-[var(--ink)]">
                  {r.model}
                </span>
                <span className="font-mono-num text-[10px] font-bold text-[var(--emerald)]">
                  {formatPriceGbp(r.bestPriceGbp)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
