"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Search, X } from "lucide-react";
import { fuzzySearchSlim, type PickerRacket } from "@/lib/slim";
import { formatPriceGbp } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";

function Slot({
  id,
  label,
  hint,
  items,
  selected,
  excludeId,
  onSelect,
  onClear,
}: {
  id: string;
  label: string;
  hint: string;
  items: PickerRacket[];
  selected: PickerRacket | null;
  excludeId: string | null;
  onSelect: (r: PickerRacket) => void;
  onClear: () => void;
}) {
  const [query, setQuery] = useState("");
  const results = useMemo(
    () => fuzzySearchSlim(items.filter((r) => r.id !== excludeId), query, 6),
    [items, query, excludeId]
  );

  return (
    <div className="rounded-3xl rb-card p-4 sm:p-5" data-testid={`slot-${id}`}>
      <h2 className="font-display text-base font-bold text-[var(--ink)] sm:text-lg">{label}</h2>
      <p className="text-xs text-[var(--ink-muted)]">{hint}</p>

      {selected ? (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[var(--volt)] bg-[var(--bg)] p-3" data-testid={`selected-${id}`}>
          <RacketPhoto brand={selected.brand} model={selected.model} year={selected.year} photo={selected.photo} variant="sm" hoverLift={false} className="h-14 w-14 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
              {selected.brand} {selected.year ?? ""}
            </div>
            <div className="line-clamp-2 font-display text-sm font-bold leading-snug text-[var(--ink)]">{selected.model}</div>
          </div>
          <Check className="h-4 w-4 shrink-0 text-[var(--emerald)]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => { onClear(); setQuery(""); }}
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label={`Change ${label.toLowerCase()}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && results[0] && query.trim()) { e.preventDefault(); onSelect(results[0]); } }}
              placeholder="Search brand, model or year..."
              aria-label={`Search: ${label}`}
              autoComplete="off"
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <ul className="mt-3 grid gap-2" aria-label={`Matches for ${label.toLowerCase()}`}>
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  data-testid="racket-option"
                  className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-left transition hover:border-[var(--volt)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <RacketPhoto brand={item.brand} model={item.model} year={item.year} photo={item.photo} variant="sm" hoverLift={false} className="h-12 w-12 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">{item.brand} {item.year ?? ""}</span>
                    <span className="line-clamp-1 block font-display text-sm font-bold text-[var(--ink)]">{item.model}</span>
                  </span>
                  <span className="font-mono-num text-xs font-medium text-[var(--emerald)]">{item.bestPriceGbp != null ? formatPriceGbp(item.bestPriceGbp) : ""}</span>
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="text-sm text-[var(--ink-muted)]">No racket matches that search.</li>}
          </ul>
        </>
      )}
    </div>
  );
}

export function UpgradePicker({
  items,
  initialY,
  initialX,
}: {
  items: PickerRacket[];
  initialY: string | null;
  initialX: string | null;
}) {
  const router = useRouter();
  const byId = useMemo(() => new Map(items.map((r) => [r.id, r])), [items]);
  const [y, setY] = useState<PickerRacket | null>(initialY ? byId.get(initialY) ?? null : null);
  const [x, setX] = useState<PickerRacket | null>(initialX ? byId.get(initialX) ?? null : null);
  const ready = y != null && x != null && y.id !== x.id;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Slot id="y" label="The racket you have now" hint="Your current racket (Y)." items={items} selected={y} excludeId={x?.id ?? null} onSelect={setY} onClear={() => setY(null)} />
        <Slot id="x" label="The racket you're thinking of" hint="The one you're tempted by (X)." items={items} selected={x} excludeId={y?.id ?? null} onSelect={setX} onClear={() => setX(null)} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!ready}
          onClick={() => ready && router.push(`/upgrade/${y!.id}-vs-${x!.id}`)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--volt)] px-5 py-2.5 text-sm font-bold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          Check the upgrade
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        {!ready && <span className="text-xs text-[var(--ink-muted)]">Pick both rackets to see what changes.</span>}
      </div>
    </div>
  );
}
