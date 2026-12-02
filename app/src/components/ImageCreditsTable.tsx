"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, Search, X } from "lucide-react";
import { formatDateUk } from "@/lib/format";
import { formatImageCredit } from "@/lib/photo";

export interface CreditTableRow {
  racketId: string;
  racketLabel: string;
  src400: string;
  cutout: boolean;
  credit: string;
  sourceName: string;
  page: string | null;
  fetched: string;
}

const PAGE_SIZE = 50;

export function ImageCreditsTable({ rows }: { rows: CreditTableRow[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    const tokens = q.split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      const hay = `${r.racketLabel} ${r.credit} ${r.sourceName} ${r.racketId}`.toLowerCase();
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
            placeholder="Search by racket, brand or shop..."
            aria-label="Filter image credits"
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2 pl-10 pr-8 text-xs text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPage(1);
              }}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <span className="font-mono-num text-xs text-[var(--ink-muted)]">
          Showing {filtered.length} of {rows.length} {rows.length === 1 ? "image" : "images"}
        </span>
      </div>

      {pageRows.length === 0 ? (
        <div className="rounded-3xl rb-card p-8 text-center text-sm text-[var(--ink-muted)]">
          {rows.length === 0
            ? "No product photos are currently listed in the manifest."
            : "No image credits match that search."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl rb-card">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)]/55 text-xs uppercase tracking-[0.1em] text-[var(--ink-faint)]">
                <th className="px-4 py-3 font-semibold">Racket</th>
                <th className="px-4 py-3 font-semibold">Credit</th>
                <th className="px-4 py-3 font-semibold">Source page</th>
                <th className="px-4 py-3 font-semibold">Fetched</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-xs sm:text-sm">
              {pageRows.map((row) => (
                <tr key={row.racketId}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/rackets/${row.racketId}`}
                      className="flex items-center gap-3 font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                    >
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] p-1 ${
                          row.cutout ? "bg-[#f2efe7] dark:bg-[#0d1930]" : "bg-[#f4f3ef]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={row.src400}
                          alt={row.racketLabel}
                          width={44}
                          height={44}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <span className="truncate">{row.racketLabel}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[var(--ink-muted)]">
                    {formatImageCredit(row.credit)}
                  </td>
                  <td className="px-4 py-3">
                    {row.page ? (
                      <a
                        href={row.page}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
                      >
                        {row.sourceName}
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-[var(--ink-faint)]">{row.sourceName}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono-num text-xs text-[var(--ink-muted)]">
                    {row.fetched ? formatDateUk(row.fetched) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Image credits pagination" className="flex items-center justify-center gap-2">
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
