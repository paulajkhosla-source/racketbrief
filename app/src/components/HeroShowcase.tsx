"use client";

import { useRef, useState } from "react";
import { useNearby } from "./useNearby";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SlimRacket } from "@/lib/slim";
import { formatPriceGbp, SHAPE_LABEL } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";

type DailyRacket = Pick<SlimRacket, "id" | "brand" | "model" | "year" | "shape" | "bestPriceGbp" | "photo">;

export function HeroShowcase({ showcase }: { showcase: DailyRacket[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const nearby = useNearby(stageRef, 200);
  const active = showcase[activeIdx] ?? showcase[0];
  if (!active) return null;

  const caption = [active.brand, active.year].filter(Boolean).join(" ") +
    (active.shape ? ` · ${SHAPE_LABEL[active.shape]}` : "");

  function photo(r: DailyRacket, large = false) {
    const image = <RacketPhoto {...r} bare variant={large ? "hero" : "sm"} />;
    return nearby ? image : <noscript>{image}</noscript>;
  }

  return (
    <div ref={stageRef} className="grid items-stretch gap-3 md:grid-cols-2 md:gap-6">
      <Link
        key={active.id}
        href={`/rackets/${active.id}`}
        prefetch={false}
        aria-label={`View ${caption}, ${active.model}`}
        className="relative isolate grid min-h-64 place-items-center overflow-hidden rounded-3xl bg-[#e5f1ff] text-[#0a1628] sm:min-h-80"
      >
        <span aria-hidden="true" className="absolute -z-10 aspect-square w-4/5 -rotate-[27deg] border-2 border-white" />
        <span aria-hidden="true" className="absolute top-1/2 left-0 -z-10 w-full -rotate-[27deg] border-b-2 border-white" />
        <div className="rb-daily-photo absolute inset-0 grid place-items-center">
          <div className={`absolute size-full ${active.photo?.cutout ? "translate-x-[6%] rotate-[22deg] drop-shadow-[8px_16px_12px_#13326040]" : "p-5"}`}>
            {photo(active, true)}
          </div>
        </div>
        <span className="absolute top-4 left-4 rounded-full bg-white px-3 py-1.5 text-xs font-bold">
          {caption}
        </span>
        <span className="absolute right-4 bottom-4 grid size-11 place-items-center rounded-full bg-[#0a1628] text-white">
          <ArrowUpRight aria-hidden="true" size={21} />
        </span>
      </Link>
      <div role="group" aria-label="Featured UK rackets" className="grid gap-2">
        {showcase.map((r, i) => (
          <button key={r.id} aria-pressed={i === activeIdx}
            onClick={() => setActiveIdx(i)}
            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border-strong)] px-3 py-2 text-left hover:border-current aria-pressed:border-transparent aria-pressed:bg-[var(--volt)] aria-pressed:text-[var(--volt-ink)] lg:px-5">
            <span className="size-14 shrink-0 lg:size-20">{photo(r)}</span>
            <span className="min-w-0 flex-1 font-display text-base leading-tight font-extrabold text-balance sm:text-xl">{r.model}</span>
            <span className="text-sm font-bold tabular-nums lg:text-base">{formatPriceGbp(r.bestPriceGbp)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
