"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePartnerHref } from "./partnerHref";
import { Plus, Search, X } from "lucide-react";
import { fuzzySearchSlim, type PickerRacket } from "@/lib/slim";
import { formatPriceGbp } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";
import { SimilarRacketPhoto } from "./SimilarRacketPhoto";
import styles from "./Comparison.module.css";

export function ComparePicker({ ids, items }: { ids: string[]; items: PickerRacket[] }) {
  const router = useRouter();
  const partnerHref = usePartnerHref();
  const [open, setOpen] = useState(ids.length === 0);
  const [query, setQuery] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const matches = useMemo(() => open ? fuzzySearchSlim(items, query, 12) : [], [open, items, query]);

  return (
    <div className="mb-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        {ids.length === 0 ? (
          <h2 className="font-display text-xl font-extrabold">Pick up to 4</h2>
        ) : (
          <>
            {ids.length < 4 && (
              <button
                type="button"
                ref={toggle}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full bg-[var(--volt)] px-4 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
              >
                {open ? <X aria-hidden size={18} /> : <Plus aria-hidden size={18} />}
                Add racket ({ids.length}/4)
              </button>
            )}
            <Link href="/compare" prefetch={false} className="rb-link py-2 text-sm font-semibold">Clear all</Link>
          </>
        )}
      </div>
      {open && (
        <div onKeyDown={(e) => {
          if (e.key === "Escape" && ids.length) {
            setOpen(false);
            toggle.current?.focus();
          }
        }}>
          <label className={styles.search}>
            <Search size={18} aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Brand, model or year"
              aria-label="Search rackets to add to comparison"
            />
          </label>
          <div className={styles.matches}>
            {matches.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => router.push(partnerHref(`/compare?ids=${encodeURIComponent([...ids, item.id].join(","))}`))}
              >
                <span className={styles.photo}>
                  {index === 0 ? (
                    <RacketPhoto {...item} bare variant="compare" priority />
                  ) : (
                    <SimilarRacketPhoto entry={item} variant="compare" className="size-full" />
                  )}
                  <Plus size={17} aria-hidden />
                </span>
                <span className={styles.model}><span>{item.brand} {item.year}</span>{item.model}</span>
                <strong>{item.bestPriceGbp == null ? "No UK stock" : formatPriceGbp(item.bestPriceGbp)}</strong>
              </button>
            ))}
            {!matches.length && <p role="status">No matches.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
