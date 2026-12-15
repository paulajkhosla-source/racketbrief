"use client";

import { useHydrated } from "./useHydrated";
import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { formatDateUk } from "@/lib/format";
import { CONFIDENCE_LABEL, racketLabel, rankTag, type GbDisplayPlayer } from "@/lib/gbDisplay";
import type { RacketPhotoSources } from "@/lib/photo";
import { useNearby } from "./useNearby";
import styles from "./GbTop10.module.css";

interface Props {
  men: GbDisplayPlayer[];
  women: GbDisplayPlayer[];
  photos: Record<string, RacketPhotoSources | null>;
  rankingDateLabel: string;
  rankingSourceUrl: string;
  basis: string;
}

type Tab = "men" | "women";

function formatShort(iso: string | null): string {
  return iso ? formatDateUk(iso) : "undated";
}

function ModelLink({ player, compact = false }: { player: GbDisplayPlayer; compact?: boolean }) {
  const model = racketLabel(player).text;
  return (
    <Link
      href={`/rackets/${player.catalogueId}`}
      prefetch={false}
      className={compact ? styles.shortcut : undefined}
      data-testid="gb-top10-racket-link"
    >
      <span className={compact ? "sr-only" : undefined}>
        {model}
        {player.linkNote && <small> {player.linkNote}</small>}
      </span>
      <ArrowUpRight size={18} aria-hidden="true" className="shrink-0" />
    </Link>
  );
}

function Ranking({ list, category, photos }: { list: GbDisplayPlayer[]; category: Tab; photos: Props["photos"] }) {
  // Open on the first linked photo in rank order. Confidence belongs to the player claim.
  const [rank, setRank] = useState(() => {
    const illustrated = list.find((p) => p.catalogueId && photos[p.catalogueId]);
    return (illustrated ?? list[0])?.rank;
  });
  const previewId = `gb-preview-${category}`;
  const preview = useRef<HTMLDivElement>(null);
  const nearby = useNearby(preview);

  return (
    <div className={styles.board}>
      <div ref={preview} id={previewId} className={styles.previews} aria-live="polite" aria-atomic="true">
        {list.map((p) => {
          const photo = p.catalogueId ? photos[p.catalogueId] : null;
          const label = racketLabel(p);
          return (
            <div key={p.rank} className={styles.profile} data-selected={rank === p.rank} data-illustrated={!!photo}>
              {photo && nearby && rank === p.rank && (
                // eslint-disable-next-line @next/next/no-img-element -- Display the credited 400px file verbatim.
                <img
                  alt=""
                  src={photo.src400}
                  loading="lazy"
                  decoding="async"
                  width="400"
                  height="400"
                  data-cutout={photo.cutout}
                  className={styles.photo}
                />
              )}
              <div className={styles.caption}>
                <div className={styles.number}>{rankTag(category, p.rank)}</div>
                <span className={styles.certainty}>{CONFIDENCE_LABEL[p.confidence]}</span>
                <h3>{p.player}</h3>
                {p.catalogueId ? (
                  rank === p.rank ? <ModelLink player={p} /> : <noscript><ModelLink player={p} /></noscript>
                ) : (
                  <span>{label.text}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ol className={styles.list}>
        {list.map((p) => {
          const shortcut = p.catalogueId && rank !== p.rank;
          return (
            <li key={p.rank} data-testid="gb-top10-row" data-kind={racketLabel(p).kind}>
              <button
                type="button"
                aria-pressed={rank === p.rank}
                aria-controls={previewId}
                onClick={() => {
                  setRank(p.rank);
                  // A lower rank can be tapped after the photo has scrolled out of view.
                  preview.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
                }}
              >
                <span className={styles.rank} data-testid="gb-top10-rank">{rankTag(category, p.rank)}</span>
                <span className={styles.player}>{p.player}</span>
                <span className={styles.brand}>{p.racketBrand}</span>
                <span className={styles.badge} data-testid="gb-top10-confidence">
                  {CONFIDENCE_LABEL[p.confidence]}
                </span>
                {!shortcut && <ChevronRight aria-hidden="true" size={16} />}
              </button>
              {shortcut && <ModelLink player={p} compact />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function GbTop10({ men, women, photos, rankingDateLabel, rankingSourceUrl, basis }: Props) {
  // Don't accept keyboard focus until the tab handlers are attached.
  const interactive = useHydrated();
  const [tab, setTab] = useState<Tab>("men");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tabs: { key: Tab; label: string; list: GbDisplayPlayer[] }[] = [
    { key: "men", label: "Men", list: men },
    { key: "women", label: "Women", list: women },
  ];

  function onTabKey(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": next = (index + 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    buttons.current[next]?.focus();
  }

  return (
    <div className="rb-gb">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-1">
        <a href={rankingSourceUrl} rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[var(--ink-muted)] hover:underline">
          <span className="hidden min-[360px]:inline">GB top 10 ·</span>
          {rankingDateLabel} <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <div
          role="tablist"
          inert={!interactive}
          aria-hidden={!interactive}
          aria-label="GB top players by category"
          className={styles.tabs}
        >
          {tabs.map((t, i) => (
            <button
              key={t.key}
              ref={(button) => { buttons.current[i] = button; }}
              type="button"
              role="tab"
              id={`gb-tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls={`gb-panel-${t.key}`}
              tabIndex={tab === t.key ? 0 : -1}
              onKeyDown={(event) => onTabKey(event, i)}
              onFocus={() => setTab(t.key)}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tabs.map((t) => (
        <div
          key={t.key}
          role="tabpanel"
          id={`gb-panel-${t.key}`}
          aria-labelledby={`gb-tab-${t.key}`}
          tabIndex={0}
          hidden={tab !== t.key}
          data-testid={`gb-top10-${t.key}`}
          className={styles.panel}
        >
          <noscript><h3 className="px-4 pt-4 font-bold sm:px-6">{t.label}</h3></noscript>
          <Ranking list={t.list} category={t.key} photos={photos} />
        </div>
      ))}

      <details className="rb-details mt-2 text-sm text-[var(--ink-muted)]" data-testid="gb-top10-sources">
        <summary className="min-h-11 cursor-pointer font-semibold text-[var(--ink)]">Ranks and sources</summary>
        <p data-testid="gb-top10-shown-note">
          Showing players whose racket we&apos;ve confirmed; more as we confirm them. &quot;Likely&quot; and &quot;Unsure&quot; are less certain.
        </p>
        <p className="mt-2" data-testid="gb-top10-note">
          Rankings: GB ranking (FIP), as of {rankingDateLabel}. {basis}.
        </p>
        <p className="mt-2">
          Gaps are players whose brand we haven&apos;t confirmed. Racket links show the catalogue version.
          Only rackets named by the brand or player are listed.
        </p>
        <div className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {tabs.map((t) => (
            <ul key={t.key} className="space-y-2">
              {t.list.map((p) => (
                <li key={p.rank}>
                  <span className="font-mono-num">{rankTag(t.key, p.rank)}</span>{" "}
                  <a href={p.sourceUrl} rel="noopener noreferrer" className="font-semibold text-[var(--accent)] underline underline-offset-2">
                    {p.player}
                  </a>{" "}
                  {p.sourceLabel && <span>· {p.sourceLabel} · model page </span>}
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
