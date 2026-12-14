"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatDateUk } from "@/lib/format";
import { CONFIDENCE_LABEL, racketLabel, rankTag, shownPlayers, type GbDisplayPlayer } from "@/lib/gbTop10";

interface Props {
  men: GbDisplayPlayer[];
  women: GbDisplayPlayer[];
  rankingDateLabel: string;
  rankingSourceUrl: string;
  basis: string;
}

type Tab = "men" | "women";

function formatShort(iso: string | null): string {
  return iso ? formatDateUk(iso) : "undated";
}

function Row({ p, category }: { p: GbDisplayPlayer; category: Tab }) {
  const label = racketLabel(p);
  const conf = CONFIDENCE_LABEL[p.confidence];
  return (
    <li
      data-testid="gb-top10-row"
      data-kind={label.kind}
      className={`flex items-start gap-3 border-t border-[var(--border)] px-4 py-3.5 first:border-t-0 sm:items-center sm:px-6 sm:py-4 ${label.kind === "model" ? "" : "opacity-90"}`}
    >
      <span
        data-testid="gb-top10-rank"
        className="font-mono-num mt-0.5 w-9 shrink-0 text-right text-sm font-extrabold text-[var(--ink-muted)] sm:mt-0"
      >
        {rankTag(category, p.rank)}
      </span>
      <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center sm:gap-4">
        <div className={`truncate text-[15px] text-[var(--ink)] ${label.kind === "model" ? "font-semibold" : "font-medium"}`}>{p.player}</div>
        <div className="min-w-0 text-sm">
          {p.catalogueId ? (
            <Link
              href={`/rackets/${p.catalogueId}`}
              data-testid="gb-top10-racket-link"
              className="font-medium text-[var(--accent)] underline underline-offset-2"
            >
              {label.text}
              {p.linkNote ? <span className="font-normal text-[var(--ink-muted)]"> ({p.linkNote})</span> : null}
            </Link>
          ) : (
            <span className={label.kind === "model" ? "font-medium text-[var(--ink)]" : "text-[var(--ink-muted)]"}>
              {label.text}
            </span>
          )}
          {conf ? (
            <span
              data-testid="gb-top10-confidence"
              className="ml-2 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 align-middle text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]"
            >
              {conf}
            </span>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function GbTop10({ men, women, rankingDateLabel, rankingSourceUrl, basis }: Props) {
  const [tab, setTab] = useState<Tab>("men");
  const tabs: { key: Tab; label: string; list: GbDisplayPlayer[] }[] = [
    { key: "men", label: "Men", list: shownPlayers(men) },
    { key: "women", label: "Women", list: shownPlayers(women) },
  ];

  return (
    <div>
      <div role="tablist" aria-label="GB top players by category" className="mb-4 inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`gb-tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`gb-panel-${t.key}`}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-5 py-2 text-sm font-bold transition ${
              tab === t.key
                ? "bg-[var(--volt)] text-[var(--volt-ink)] shadow-sm"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tabs.map((t) => (
        <div
          key={t.key}
          role="tabpanel"
          id={`gb-panel-${t.key}`}
          aria-labelledby={`gb-tab-${t.key}`}
          hidden={tab !== t.key}
          data-testid={`gb-top10-${t.key}`}
          className="rounded-3xl rb-card overflow-hidden"
        >
          <ol>
            {t.list.map((p) => (
              <Row key={p.rank} p={p} category={t.key} />
            ))}
          </ol>
        </div>
      ))}

      <p className="mt-4 text-xs font-medium text-[var(--ink-muted)]" data-testid="gb-top10-shown-note">
        Showing players whose racket we&apos;ve confirmed; more as we confirm them. &quot;Likely&quot; and &quot;Unsure&quot; are less certain.
      </p>

      <p className="mt-1 text-xs text-[var(--ink-muted)]" data-testid="gb-top10-note">
        Rankings: GB ranking (FIP), as of {rankingDateLabel}.{" "}
        <a href={rankingSourceUrl} rel="noopener noreferrer" className="font-medium text-[var(--accent)] underline underline-offset-2">
          Ranking source
        </a>
      </p>

      <details className="rb-details mt-2 text-xs text-[var(--ink-muted)]" data-testid="gb-top10-sources">
        <summary className="cursor-pointer font-semibold text-[var(--ink)]">Sources and how we confirm</summary>
        <p className="mt-2">
          Numbers are GB ranks, so gaps are players we haven&apos;t confirmed yet. Racket links go to RacketBrief pages.
          Only rackets named by the brand or player are listed.
        </p>
        <p className="mt-2">{basis}.</p>
        <div className="mt-2 grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {tabs.map((t) => (
            <ul key={t.key} className="space-y-1">
              {t.list.map((p) => (
                <li key={p.rank}>
                  <span className="font-mono-num">{rankTag(t.key, p.rank)}</span> {p.player}:{" "}
                  {p.sourceLabel ? <>{p.sourceLabel}; model page: </> : null}
                  <a href={p.sourceUrl} rel="noopener noreferrer" className="text-[var(--accent)] underline underline-offset-2">
                    source
                  </a>{" "}
                  ({formatShort(p.sourceDate)}, checked {formatShort(p.checked)})
                </li>
              ))}
            </ul>
          ))}
        </div>
      </details>
    </div>
  );
}
