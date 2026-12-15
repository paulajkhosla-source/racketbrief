"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Info } from "lucide-react";
import { useNearby } from "@/components/useNearby";
import styles from "./brand.module.css";

interface Card {
  id: string;
  price: number;
  content: ReactNode;
}

// Paint the lead model first. The other two share their files with the grid.
export function Lineup({ sources }: { sources: string[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const ready = useNearby(stage);
  const sides = sources.slice(1).map((src) => (
    // eslint-disable-next-line @next/next/no-img-element -- reuse the pre-sized local 400px WebP from the grid
    <img key={src} src={src} width={400} height={400} alt="" fetchPriority="low" />
  ));
  return (
    <div ref={stage} aria-hidden="true" className={styles.lineup}>
      {/* eslint-disable-next-line @next/next/no-img-element -- prioritise the existing local 400px WebP */}
      <img src={sources[0]} width={400} height={400} alt="" fetchPriority="high" />
      {ready ? sides : <noscript>{sides}</noscript>}
    </div>
  );
}

// Sort only the featured selection. The badge always shows its original rank.
export function RankedGrid({ cards, basis }: { cards: Card[]; basis: ReactNode }) {
  const [byPrice, setByPrice] = useState(false);
  const sorted = byPrice ? [...cards].sort((a, b) => a.price - b.price) : cards;

  return (
    <section aria-labelledby="ranked-heading">
      <div className={styles.toolbar}>
        <h2 id="ranked-heading" className="font-display text-3xl font-extrabold sm:text-5xl">
          Top {cards.length}
        </h2>
        <div role="group" aria-label="Sort top picks" className={styles.sort}>
          <button type="button" aria-pressed={!byPrice} onClick={() => setByPrice(false)}>
            <ArrowDownWideNarrow aria-hidden="true" size={16} /> Rank
          </button>
          <button type="button" aria-pressed={byPrice} onClick={() => setByPrice(true)}>
            <ArrowUpNarrowWide aria-hidden="true" size={16} /> Price
          </button>
        </div>
        <details className={styles.basis}>
          <summary>
            <Info aria-hidden="true" size={15} /> How we rank
          </summary>
          {basis}
        </details>
      </div>
      <p className="sr-only" role="status">{byPrice ? "Lowest price first" : "Highest rank first"}</p>
      <ol className={styles.grid} aria-labelledby="ranked-heading">
        {sorted.map(({ id, content }) => (
          <li key={id} data-testid="landing-row" className={styles.card}>{content}</li>
        ))}
      </ol>
    </section>
  );
}
