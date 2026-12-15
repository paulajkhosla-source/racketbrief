"use client";

import { useRef } from "react";
import { useNearby } from "./useNearby";
import type { CompareEntry } from "@/lib/compareEntry";
import { RacketPhoto } from "./RacketPhoto";

// Native lazy loading can request every related photo before the main photo paints.
export function SimilarRacketPhoto({ entry, className = "aspect-[4/5] w-full max-w-[13rem]", variant = "card" }: {
  entry: CompareEntry;
  className?: string;
  variant?: "card" | "compare";
}) {
  const box = useRef<HTMLDivElement>(null);
  const nearby = useNearby(box);
  const image = <RacketPhoto {...entry} variant={variant} bare />;
  return (
    <div ref={box} className={className}>
      {nearby || !entry.photo ? image : <noscript>{image}</noscript>}
    </div>
  );
}
