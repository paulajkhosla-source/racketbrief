"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Scale, Search } from "lucide-react";
import type { BallRow } from "@/lib/ballView";
import { formatPerBall } from "@/lib/ballView";
import { BallPhoto } from "./BallPhoto";
import { ScoreChip } from "./ScoreChip";
import { RetailerLink, PriceDisclosure } from "@/components/RetailerLink";

type Sort = "speed" | "price" | "longevity" | "name";
const MAX_COMPARE = 4;

function sortRows(rows: BallRow[], by: Sort): BallRow[] {
  const key = (r: BallRow): number | null =>
    by === "speed" ? (r.speed.value == null ? null : -(r.speed.value * 10 + (r.speed.confidence === "independent" ? 2 : r.speed.confidence === "brand" ? 1 : 0)))
    : by === "longevity" ? (r.longevity.value == null ? null : -((r.longevity.confidence === "independent" ? 100 : 0) + r.longevity.value))
    : by === "price" ? r.perBall
    : 0;
  return [...rows].sort((a, b) => {
    const ka = key(a), kb = key(b);
    if (ka == null && kb != null) return 1;
    if (kb == null && ka != null) return -1;
    if (ka != null && kb != null && ka !== kb) return ka - kb;
    return a.name.localeCompare(b.name);
  });
}

export function BallBrowser({ rows, brands, approvals }: { rows: BallRow[]; brands: string[]; approvals: string[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("speed");
  const [type, setType] = useState("any");
  const [speed, setSpeed] = useState("any");
  const [approval, setApproval] = useState("any");
  const [brand, setBrand] = useState("any");
  const [ukOnly, setUkOnly] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);

  const shown = useMemo(() => {
    const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const f = rows.filter((r) => {
      if (ukOnly && !r.inStock) return false;
      if (brand !== "any" && r.brand !== brand) return false;
      if (type === "unknown" ? r.type != null : type !== "any" && r.type !== type) return false;
      if (speed === "unknown" ? r.speed.value != null : speed !== "any" && String(r.speed.value) !== speed) return false;
      if (approval === "none" ? r.approvals.length > 0 : approval !== "any" && !r.approvals.includes(approval)) return false;
      return tokens.every((t) => r.name.toLowerCase().includes(t));
    });
    return sortRows(f, sort);
  }, [rows, q, sort, type, speed, approval, brand, ukOnly]);

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_COMPARE ? p : [...p, id]));

  const select = "rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--ink)]";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2.5 rounded-2xl rb-card p-4" role="group" aria-label="Filter and sort balls">
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search balls</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search brand or model" aria-label="Search balls"
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2 pl-9 pr-3 text-xs text-[var(--ink)]" />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">Sort
          <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={select}>
            <option value="speed">Fastest first</option>
            <option value="price">Cheapest per ball</option>
            <option value="longevity">Longest-lasting (tested first)</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">Speed
          <select aria-label="Speed" value={speed} onChange={(e) => setSpeed(e.target.value)} className={select}>
            <option value="any">Any</option><option value="3">Fast</option><option value="2">Medium</option><option value="1">Slow / control</option><option value="unknown">Not enough data</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">Type
          <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)} className={select}>
            <option value="any">Any</option><option value="pressurised">Pressurised</option><option value="pressureless">Pressureless</option><option value="unknown">Not stated</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">Approval
          <select aria-label="Approval" value={approval} onChange={(e) => setApproval(e.target.value)} className={select}>
            <option value="any">Any</option>
            {approvals.map((a) => <option key={a} value={a}>{a}</option>)}
            <option value="none">None stated</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">Brand
          <select aria-label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} className={select}>
            <option value="any">All brands</option>
            {brands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        <label className="inline-flex items-center gap-2 py-2 text-xs font-medium text-[var(--ink)]">
          <input type="checkbox" checked={ukOnly} onChange={(e) => setUkOnly(e.target.checked)} /> In UK stock only
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ink-muted)]" data-testid="ball-count">
          {shown.length} of {rows.length} balls
        </p>
        <PriceDisclosure
          prices={shown.filter((r) => r.perBallUrl).map((r) => ({ url: r.perBallUrl!, retailerId: r.perBallRetailerId ?? undefined }))}
        />
        {picked.length > 0 && (
          <Link href={`/balls/compare?ids=${encodeURIComponent(picked.join(","))}`} data-testid="ball-compare-link"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-4 py-2 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]">
            <Scale className="h-4 w-4" aria-hidden="true" /> Compare {picked.length}
          </Link>
        )}
      </div>

      <ul className="grid gap-3 md:grid-cols-2" aria-label="Padel balls">
        {shown.map((r) => (
          <li key={r.id} data-testid="ball-row" className="flex gap-3.5 rounded-2xl rb-card p-4">
            <Link href={`/balls/${r.id}`} className="shrink-0" aria-label={`${r.name} details`}>
              <BallPhoto src={r.photo} alt={r.name} cutout={r.photoCutout} className="h-20 w-20" />
            </Link>
            <div className="min-w-0 flex-1 space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faint)]">{r.brand}</span>
              <Link href={`/balls/${r.id}`} className="block truncate font-display text-lg font-extrabold text-[var(--ink)] hover:text-[var(--accent)]">
                {r.model}
              </Link>
              <div className="flex flex-wrap gap-1.5">
                <ScoreChip name="Speed" score={r.speed} testId="speed-chip" />
                <ScoreChip name="Longevity" score={r.longevity} testId="longevity-chip" />
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--ink-muted)]">
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">{r.type ? (r.type === "pressurised" ? "Pressurised" : "Pressureless") : "Type: Not stated"}</span>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">{r.approvals.length ? r.approvals.join(", ") : "Approvals: Not stated"}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div>
                  <span className="font-mono-num text-base font-extrabold text-[var(--ink)]" data-testid="per-ball">{formatPerBall(r.perBall)}</span>
                  {r.perBall != null && <span className="text-[11px] text-[var(--ink-muted)]"> per ball</span>}
                  {r.perBallUrl && r.perBallPrimaryUrl && r.perBallPrimaryRetailer ? (
                    <>
                      <span className="ml-2 text-[11px] text-[var(--ink-muted)]">{r.perBallRetailer} · {r.perBallPack}{r.perBallShipsFrom && r.perBallShipsFrom !== "UK" ? ` · ships from ${r.perBallShipsFrom}` : ""}</span>
                      <RetailerLink url={r.perBallPrimaryUrl} retailerId={r.perBallPrimaryRetailerId ?? undefined} className="ml-2 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline">
                        {r.perBallPrimaryRetailer} <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </RetailerLink>
                    </>
                  ) : r.perBallUrl ? (
                    <RetailerLink url={r.perBallUrl} retailerId={r.perBallRetailerId ?? undefined} className="ml-2 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline">
                      {r.perBallRetailer} · {r.perBallPack}{r.perBallShipsFrom && r.perBallShipsFrom !== "UK" ? ` · ships from ${r.perBallShipsFrom}` : ""} <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </RetailerLink>
                  ) : null}
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                  <input type="checkbox" checked={picked.includes(r.id)} onChange={() => toggle(r.id)} aria-label={`Compare ${r.name}`}
                    disabled={!picked.includes(r.id) && picked.length >= MAX_COMPARE} />
                  Compare
                </label>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="text-sm text-[var(--ink-muted)]">No balls match these filters.</p>}
    </div>
  );
}
