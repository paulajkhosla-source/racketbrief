"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { usePartnerHref } from "./partnerHref";
import { ArrowRight, Check, Search, X } from "lucide-react";
import { fuzzySearchSlim, type PickerRacket } from "@/lib/slim";
import { formatPriceGbp } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";
import styles from "./Comparison.module.css";

function Slot({ id, label, items, selected, excludeId, onSelect }: {
  id: "y" | "x";
  label: string;
  items: PickerRacket[];
  selected: PickerRacket | null;
  excludeId: string | null;
  onSelect: (r: PickerRacket | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(
    () => open ? fuzzySearchSlim(items.filter((r) => r.id !== excludeId), query, 6) : [],
    [items, query, excludeId, open]
  );

  function choose(racket: PickerRacket | null) {
    onSelect(racket);
    setQuery("");
    setOpen(false);
  }

  return (
    <div className={styles.slot} data-testid={`slot-${id}`}
      onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <h2>
        <span aria-hidden>{id === "y" ? 1 : 2}</span> {label}
      </h2>
      {selected ? (
        <div className={styles.selection} data-testid={`selected-${id}`}>
          <div className={styles.photo}><RacketPhoto {...selected} bare variant="compare" /></div>
          <span className={styles.model}>
            <span>{selected.brand} {selected.year}</span>
            {selected.model}
          </span>
          <Check size={20} className="shrink-0 text-[var(--emerald)]" aria-hidden />
          <button type="button" onClick={() => choose(null)}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[var(--bg-subtle)]"
            aria-label={`Change ${label.toLowerCase()}`}>
            <X size={18} aria-hidden />
          </button>
        </div>
      ) : (
        <>
          <label className={styles.search}>
            <Search size={18} aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && results[0] && query.trim()) {
                  event.preventDefault();
                  choose(results[0]);
                }
              }}
              placeholder="Brand, model or year"
              aria-label={`Search: ${label}`}
              autoComplete="off"
            />
          </label>
          {open && (
            <ul className="mt-3 grid gap-2" aria-label={`Matches for ${label.toLowerCase()}`}>
              {results.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => choose(item)} data-testid="racket-option"
                    className={styles.selection}>
                    <span className={styles.photo}><RacketPhoto {...item} bare variant="sm" /></span>
                    <span className={styles.model}>
                      <span>{item.brand} {item.year}</span>
                      {item.model}
                    </span>
                    {item.bestPriceGbp != null && <strong>{formatPriceGbp(item.bestPriceGbp)}</strong>}
                  </button>
                </li>
              ))}
              {!results.length && <li className="text-sm" role="status">No racket matches that search.</li>}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export function UpgradePicker({ items, initialY, initialX }: {
  items: PickerRacket[];
  initialY: string | null;
  initialX: string | null;
}) {
  const router = useRouter();
  const partnerHref = usePartnerHref();
  const [y, setY] = useState(() => items.find((r) => r.id === initialY) ?? null);
  const [x, setX] = useState(() => items.find((r) => r.id === initialX && initialX !== initialY) ?? null);
  const ready = y != null && x != null && y.id !== x.id;

  return (
    <div className={styles.picker}>
      <Slot id="y" label="Your current racket" items={items} selected={y} excludeId={x?.id ?? null} onSelect={setY} />
      <Slot id="x" label="Your next racket" items={items} selected={x} excludeId={y?.id ?? null} onSelect={setX} />
      <button
        type="button"
        disabled={!ready}
        onClick={() => ready && router.push(partnerHref(`/upgrade/${y.id}-vs-${x.id}`))}
      >
        Check the upgrade <ArrowRight size={17} aria-hidden />
      </button>
    </div>
  );
}
