"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  Search,
  X,
} from "lucide-react";
import type { BalanceBand, FaceMaterial, FeelScores, Shape, Surface } from "@engine/types";
import { encodeProfile, type Pick, type Profile } from "@engine/engine";
import {
  BALANCE_SHORT,
  formatDateUk,
  formatPriceGbp,
  formatTouch,
  formatWeight,
  SHAPE_LABEL,
} from "@/lib/format";
import type { RacketPhotoData } from "@/lib/photo";
import { RacketPhoto } from "./RacketPhoto";
import { FitDots } from "./FitDots";
import { ConfidenceBadge, RoleBadge } from "./Badges";
import { ConflictPopover, type ConflictEntry } from "./ConflictPopover";
import { CompareButton } from "./CompareButton";
import { RetailerLink, PriceDisclosure } from "./RetailerLink";

export interface RankedRow {
  rank: number;
  id: string;
  brand: string;
  model: string;
  year: number | null;
  shape: Shape | null;
  balance: BalanceBand | null;
  weightMin: number | null;
  weightMax: number | null;
  surface: Surface | null;
  face: FaceMaterial | null;
  touch: FeelScores["touch"];
  confidence: FeelScores["confidence"];
  photo: RacketPhotoData | null;
  score: number;
  fit: number;
  shortlistRole: Pick["role"] | null;
  sameFamilyAsLiked: boolean;
  changeChecks: { label: string; status: boolean | null }[];
  conflicts: ConflictEntry[];
  bestPriceGbp: number | null;
  retailer: string | null;
  retailerId: string | null;
  retailerUrl: string | null;
  priceChecked: string | null;
  primaryRetailer: string | null;
  primaryRetailerId: string | null;
  primaryRetailerUrl: string | null;
}

const PAGE_SIZE = 30;

export function RankedListView({
  profile,
  rows,
  likedLabel,
  generatedAt,
}: {
  profile: Profile;
  rows: RankedRow[];
  likedLabel: string | null;
  generatedAt: string;
}) {
  const router = useRouter();
  const [filterText, setFilterText] = useState("");
  const [page, setPage] = useState(1);

  const filteredRows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return rows;
    const tokens = q.split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      const hay = `${r.brand} ${r.model} ${r.year ?? ""}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }, [filterText, rows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  const qs = encodeProfile(profile);

  const setAudience = (aud: Profile["audience"]) => {
    const next: Profile = {
      ...profile,
      audience: profile.audience === aud ? undefined : aud,
    };
    router.push(`/results/all?${encodeProfile(next)}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/results?${qs}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to top 5 picks
        </Link>

        <span className="font-mono-num text-xs text-[var(--ink-faint)]">
          Prices checked {formatDateUk(generatedAt)}
        </span>
      </div>

      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
          Full deterministic ranking · engine rankAll()
        </p>
        <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
          All {rows.length} matching UK rackets
        </h1>
        <PriceDisclosure
          prices={rows.filter((r) => r.retailerUrl).map((r) => ({ url: r.retailerUrl!, retailerId: r.retailerId ?? undefined }))}
        />
        <p className="max-w-2xl text-sm text-[var(--ink-muted)]">
          Ordered strictly by engine score from highest to lowest without brand caps or family
          deduplication.{" "}
          {likedLabel ? (
            <>
              Compared against your <strong className="text-[var(--ink)]">{likedLabel}</strong>.
            </>
          ) : null}
        </p>
      </header>

      {/* Search within ranked list + Audience chips */}
      <div className="flex flex-col gap-3 rounded-2xl rb-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filterText}
            onChange={(e) => {
              setFilterText(e.target.value);
              setPage(1);
            }}
            placeholder="Find a racket in this ranked list..."
            aria-label="Filter ranked rackets by brand or model"
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] py-2 pl-10 pr-8 text-xs text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => {
                setFilterText("");
                setPage(1);
              }}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-[var(--ink-faint)] mr-1">Audience:</span>
          {(
            [
              { value: "any", label: "Show women's models" },
              { value: "women", label: "Women's" },
              { value: "junior", label: "Junior" },
            ] as const
          ).map((chip) => {
            const active = profile.audience === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                aria-pressed={active}
                onClick={() => setAudience(chip.value)}
                className={`rounded-xl border px-3 py-1.5 font-semibold transition cursor-pointer ${
                  active
                    ? "border-[var(--volt)] bg-[var(--volt)] text-[var(--volt-ink)]"
                    : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ranked rows */}
      {pageRows.length === 0 ? (
        <div className="rounded-3xl rb-card p-8 text-center text-sm text-[var(--ink-muted)]">
          No matching rackets found.
        </div>
      ) : (
        <div className="space-y-3">
          {pageRows.map((row) => (
            <article
              key={row.id}
              className="flex flex-col gap-4 rounded-2xl rb-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex w-10 shrink-0 flex-col items-center pt-1">
                  <span className="font-mono-num text-sm font-extrabold text-[var(--ink)]">
                    #{row.rank}
                  </span>
                  <span
                    className="font-mono-num text-[10px] text-[var(--ink-faint)]"
                    title="Raw engine score"
                  >
                    {row.score.toFixed(1)}
                  </span>
                </div>

                <Link href={`/rackets/${row.id}`} className="shrink-0">
                  <RacketPhoto
                    brand={row.brand}
                    model={row.model}
                    year={row.year}
                    photo={row.photo}
                    variant="sm"
                    className="h-16 w-16"
                  />
                </Link>

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.shortlistRole && <RoleBadge role={row.shortlistRole} />}
                    {row.sameFamilyAsLiked && (
                      <span className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                        Same model family
                      </span>
                    )}
                    <ConfidenceBadge confidence={row.confidence} />
                    {row.conflicts.length > 0 && (
                      <ConflictPopover entries={row.conflicts} compact />
                    )}
                  </div>

                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faint)]">
                      {row.brand} {row.year ? `· ${row.year}` : ""}
                    </span>
                    <Link
                      href={`/rackets/${row.id}`}
                      className="block font-display text-lg font-extrabold text-[var(--ink)] hover:text-[var(--accent)] truncate"
                    >
                      {row.model}
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--ink-muted)]">
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">
                      {row.shape ? SHAPE_LABEL[row.shape] : "Shape: Not published"}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">
                      {row.balance ? BALANCE_SHORT[row.balance] : "Balance: Not published"}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-num">
                      {formatWeight(row.weightMin, row.weightMax)}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">
                      {row.touch ? formatTouch(row.touch) : "Touch: Not published"}
                    </span>
                  </div>

                  {row.changeChecks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {row.changeChecks.map((c) => (
                        <span
                          key={c.label}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            c.status === true
                              ? "bg-[var(--emerald-soft)] text-[var(--emerald)]"
                              : c.status === false
                                ? "bg-[var(--rose-soft)] text-[var(--rose)]"
                                : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                          }`}
                        >
                          {c.status === true ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : c.status === false ? (
                            <X className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <HelpCircle className="h-3 w-3" aria-hidden="true" />
                          )}
                          {c.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 shrink-0">
                <FitDots fit={row.fit} />
                <div className="text-right">
                  <div className="font-mono-num text-base font-extrabold text-[var(--ink)]">
                    {formatPriceGbp(row.bestPriceGbp)}
                  </div>
                  {row.retailer && row.retailerUrl && row.primaryRetailerUrl && row.primaryRetailer && row.primaryRetailerUrl !== row.retailerUrl ? (
                    <>
                      <div className="text-[11px] text-[var(--ink-muted)]">from {row.retailer}</div>
                      <RetailerLink
                        url={row.primaryRetailerUrl}
                        retailerId={row.primaryRetailerId ?? undefined}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                      >
                        {row.primaryRetailer}
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </RetailerLink>
                    </>
                  ) : row.retailer && row.retailerUrl ? (
                    <RetailerLink
                      url={row.retailerUrl}
                      retailerId={row.retailerId ?? undefined}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
                    >
                      {row.retailer}
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </RetailerLink>
                  ) : null}
                </div>
                <CompareButton
                  entry={{
                    id: row.id,
                    brand: row.brand,
                    model: row.model,
                    year: row.year,
                    photo: row.photo,
                  }}
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav aria-label="Ranked list pagination" className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>
          <span className="px-3 font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
