"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, Search, X } from "lucide-react";
import { formatDateUk } from "@/lib/format";
import styles from "./ImageCreditsTable.module.css";
import { formatImageCredit } from "@/lib/photo";
import { useNearby } from "./useNearby";

export interface CreditTableRow {
  id: string;
  label: string;
  src400: string;
  cutout: boolean;
  credit: string;
  sourceName: string;
  page: string | null;
  fetched: string;
}

const PAGE_SIZE = 50;

function CreditPhoto({ row }: { row: CreditTableRow }) {
  const frame = useRef<HTMLSpanElement>(null);
  const nearby = useNearby(frame, 160);
  const photo = (
    // eslint-disable-next-line @next/next/no-img-element -- Use the existing manifest thumbnail.
    <img width={80} height={80} alt="" fetchPriority="low"
      src={row.src400} data-cutout={row.cutout} decoding="async" />
  );
  return (
    <span ref={frame} className={styles.thumbnail}>
      {nearby ? photo : <noscript>{photo}</noscript>}
    </span>
  );
}

export function ImageCreditsTable({ rows, balls = false }: { rows: CreditTableRow[]; balls?: boolean }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    const tokens = q.split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      const hay = `${r.label} ${r.credit} ${r.sourceName} ${r.id}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }, [query, rows]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={balls ? "Ball, brand or shop" : "Racket, brand or shop"}
            aria-label={balls ? "Filter ball image credits" : "Filter image credits"}
            className="min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2 pl-10 pr-8 text-base text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPage(1);
              }}
              aria-label={balls ? "Clear ball filter" : "Clear filter"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <span role="status" className="font-mono-num text-xs text-[var(--ink-muted)]">
          {filtered.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} images
        </span>
      </div>

      {pageRows.length === 0 ? (
        <div className="rounded-3xl rb-card p-8 text-center text-sm text-[var(--ink-muted)]">
          {rows.length === 0
            ? "No product photos are currently listed in the manifest."
            : "No image credits match that search."}
        </div>
      ) : (
        <table className={styles.credits} data-testid={balls ? "ball-credits" : "racket-credits"}>
          <thead>
            <tr><th>{balls ? "Ball" : "Racket"}</th><th>Credit and source</th><th>Fetched</th></tr>
          </thead>
          <tbody>
            {pageRows.map((row) => {
              const credit = formatImageCredit(row.credit);
              const label = row.sourceName && !credit.includes(row.sourceName) ? `${credit} · ${row.sourceName}` : credit;
              return (
                <tr key={row.id}>
                  <td>
                    <Link prefetch={false} href={`/${balls ? "balls" : "rackets"}/${row.id}`}>
                      <CreditPhoto row={row} />
                      {row.label}
                    </Link>
                  </td>
                  <td>
                    {row.page ? (
                      <a href={row.page} target="_blank" rel="noopener noreferrer">
                        {label}<ExternalLink size={13} aria-hidden />
                      </a>
                    ) : label}
                  </td>
                  <td>{row.fetched ? formatDateUk(row.fetched) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {totalPages > 1 && (
        <nav aria-label={balls ? "Ball credits pagination" : "Image credits pagination"} className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-3 text-xs sm:px-3.5 font-semibold text-[var(--ink)] disabled:cursor-default disabled:text-[var(--ink-muted)] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>
          <span className="px-1 font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-3 text-xs sm:px-3.5 font-semibold text-[var(--ink)] disabled:cursor-default disabled:text-[var(--ink-muted)] cursor-pointer"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
