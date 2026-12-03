"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Scale, Search, X } from "lucide-react";
import type { FeelScores, Racket, Sourced } from "@engine/types";
import { FEEL_WORDS, type FeelWord } from "@engine/feel";
import { bestPrice } from "@engine/engine";
import { sortPricesForDisplay } from "@/lib/affiliate";
import { fuzzySearchSlim, type SlimRacket } from "@/lib/slim";
import {
  AUDIENCE_LABEL,
  CONFIDENCE_LABEL,
  formatDateUk,
  formatPriceGbp,
  formatSpecValue,
  formatTouch,
  getSpecConflictEntry,
  SPEC_LABELS,
} from "@/lib/format";
import { formatImageCredit, type RacketPhotoData } from "@/lib/photo";
import { RacketPhoto } from "./RacketPhoto";
import { FeelBars } from "./FeelBars";
import { ShipsFromBadge } from "./Badges";
import { ConfidencePopover } from "./ConfidencePopover";
import { ConflictPopover } from "./ConflictPopover";
import { FeelWordTooltip } from "./FeelWordTooltip";
import { RetailerLink, PriceDisclosure } from "./RetailerLink";

export interface CompareRacketBundle {
  racket: Racket;
  feel: FeelScores;
  feelWords: Record<FeelWord, number | null>;
  photo: RacketPhotoData | null;
}

const SPEC_ORDER: (keyof Racket["specs"])[] = [
  "shape",
  "balance",
  "weightMin",
  "weightMax",
  "face",
  "carbonK",
  "core",
  "surface",
  "level",
  "thicknessMm",
  "statedFeel",
  "adjustableWeight",
];

const FEEL_WORD_KEYS: FeelWord[] = ["connection", "bite", "plush", "easy_power"];

export function CompareView({
  bundles,
  slimItems,
}: {
  bundles: CompareRacketBundle[];
  slimItems: SlimRacket[];
}) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(bundles.length === 0);
  const [query, setQuery] = useState("");

  const currentIds = bundles.map((b) => b.racket.id);

  const candidates = useMemo(() => {
    const filtered = slimItems.filter((item) => !currentIds.includes(item.id));
    return fuzzySearchSlim(filtered, query, 12);
  }, [currentIds, query, slimItems]);

  const updateIds = (nextIds: string[]) => {
    const unique = [...new Set(nextIds)].slice(0, 4);
    if (unique.length === 0) {
      router.push("/compare");
    } else {
      router.push(`/compare?ids=${encodeURIComponent(unique.join(","))}`);
    }
  };

  const addRacket = (id: string) => {
    updateIds([...currentIds, id]);
    setQuery("");
    if (currentIds.length + 1 >= 4) setPickerOpen(false);
  };

  const removeRacket = (id: string) => {
    updateIds(currentIds.filter((x) => x !== id));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Side-by-side specification check
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)] sm:text-4xl">
            Compare padel rackets
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs text-[var(--ink-muted)] sm:text-sm">
            Up to 4 rackets with source links, checked dates, conflict popovers and feel bars.
            Unknowns are marked &ldquo;Not published&rdquo;.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentIds.length < 4 && (
            <button
              type="button"
              onClick={() => setPickerOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-3.5 py-2 text-xs font-bold text-[var(--volt-ink)] transition hover:bg-[var(--volt-hover)] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add racket ({currentIds.length}/4)
            </button>
          )}
          {currentIds.length > 0 && (
            <button
              type="button"
              onClick={() => updateIds([])}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Add Racket Picker Panel */}
      {pickerOpen && currentIds.length < 4 && (
        <div className="mt-5 rounded-3xl rb-card p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-[var(--ink)] sm:text-lg">
              Add a racket to compare
            </h2>
            {bundles.length > 0 && (
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                aria-label="Close racket picker"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brand, model or year..."
              aria-label="Search rackets to add to comparison"
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {candidates.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => addRacket(item.id)}
                className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left transition hover:border-[var(--volt)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <RacketPhoto
                  brand={item.brand}
                  model={item.model}
                  year={item.year}
                  photo={item.photo}
                  variant="sm"
                  hoverLift={false}
                  className="h-14 w-14 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                    {item.brand} {item.year ?? ""}
                  </div>
                  <div className="line-clamp-2 font-display text-sm font-bold leading-snug text-[var(--ink)]">
                    {item.model}
                  </div>
                  <div className="font-mono-num text-xs font-medium text-[var(--emerald)]">
                    {formatPriceGbp(item.bestPriceGbp)}
                  </div>
                </div>
                <Plus className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {bundles.length === 0 ? (
        <div className="mt-8 rounded-3xl rb-card p-10 text-center space-y-3">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--ink)]">
            <Scale className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            Pick up to 4 rackets above to compare
          </h2>
          <p className="mx-auto max-w-md text-sm text-[var(--ink-muted)]">
            You can also tap Compare on any card in the{" "}
            <Link href="/rackets" className="font-semibold text-[var(--accent)] underline">
              full catalogue
            </Link>{" "}
            or on your quiz results.
          </p>
        </div>
      ) : (
        <>
        {/* Scrollable table on mobile (<lg) with sticky top-0 header; viewport-sticky top-16 on desktop (lg:) */}
        <div className="mt-6 rounded-3xl rb-card overflow-x-auto lg:overflow-x-visible">
          <table className="w-full min-w-[420px] sm:min-w-[680px] border-separate border-spacing-0 text-left">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 top-0 lg:top-16 z-30 w-[92px] max-w-[96px] sm:w-44 sm:max-w-none bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-bottom text-[10px] sm:text-xs font-bold uppercase tracking-[0.1em] text-[var(--ink-faint)] border-b border-r border-[var(--border-strong)] rounded-tl-3xl"
                >
                  Spec
                </th>
                {bundles.map(({ racket, feel, photo }, bIdx) => {
                  const bp = bestPrice(racket);
                  const isLast = bIdx === bundles.length - 1;
                  return (
                    <th
                      key={racket.id}
                      scope="col"
                      className={`sticky top-0 lg:top-16 z-20 min-w-[148px] sm:min-w-[210px] bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top border-b border-[var(--border-strong)] ${
                        isLast ? "rounded-tr-3xl" : "border-r border-[var(--border)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <Link
                          href={`/rackets/${racket.id}`}
                          className="group flex items-start gap-2.5 min-w-0 flex-1"
                        >
                          {/* Desktop-only 96px tall photo inside sticky header; mobile keeps header compact */}
                          <div className="hidden sm:block shrink-0">
                            <RacketPhoto
                              brand={racket.brand}
                              model={racket.model}
                              year={racket.year}
                              photo={photo}
                              variant="compare"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-faint)]">
                              {racket.brand} {racket.year ? `· ${racket.year}` : ""}
                            </div>
                            <div className="mt-0.5 line-clamp-2 whitespace-normal break-words font-display text-xs sm:text-base font-extrabold leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                              {racket.model}
                            </div>
                            <div className="mt-1 font-mono-num text-xs sm:text-sm font-bold text-[var(--emerald)]">
                              {formatPriceGbp(bp?.priceGbp)}
                            </div>
                          </div>
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeRacket(racket.id)}
                          aria-label={`Remove ${racket.brand} ${racket.model}`}
                          className="shrink-0 rounded-lg p-1 text-[var(--ink-faint)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      </div>
                      <div className="mt-2 hidden sm:flex flex-col gap-1">
                        <ConfidencePopover racket={racket} confidence={feel.confidence} />
                        {photo && (
                          <span className="text-[10px] font-normal text-[var(--ink-faint)]">
                            {photo.page ? (
                              <a
                                href={photo.page}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-[var(--accent)] hover:underline"
                              >
                                {formatImageCredit(photo.credit)}
                              </a>
                            ) : (
                              formatImageCredit(photo.credit)
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="text-xs sm:text-sm">
              {/* Mobile-only Racket Visual & Confidence row so sticky header stays super compact */}
              <tr className="sm:hidden">
                <th
                  scope="row"
                  className="sticky left-0 z-10 w-[92px] max-w-[96px] bg-[var(--bg-elevated)] p-2.5 align-middle text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)] border-b border-r border-[var(--border)]"
                >
                  Frame
                </th>
                {bundles.map(({ racket, feel, photo }, bIdx) => (
                  <td
                    key={racket.id}
                    className={`bg-[var(--bg-elevated)] p-2.5 align-top border-b border-[var(--border)] ${
                      bIdx < bundles.length - 1 ? "border-r" : ""
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1.5">
                      <RacketPhoto
                        brand={racket.brand}
                        model={racket.model}
                        year={racket.year}
                        photo={photo}
                        variant="compare"
                      />
                      {photo && (
                        <span className="text-center text-[9px] leading-tight text-[var(--ink-faint)]">
                          {photo.page ? (
                            <a
                              href={photo.page}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-[var(--accent)] hover:underline"
                            >
                              {formatImageCredit(photo.credit)}
                            </a>
                          ) : (
                            formatImageCredit(photo.credit)
                          )}
                        </span>
                      )}
                      <ConfidencePopover racket={racket} confidence={feel.confidence} />
                    </div>
                  </td>
                ))}
              </tr>

              {/* Feel bars section */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 w-[92px] max-w-[96px] sm:w-44 sm:max-w-none bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)] border-b border-r border-[var(--border)]"
                >
                  Feel profile
                  <span className="mt-1 block font-normal normal-case tracking-normal text-[10px] sm:text-[11px] text-[var(--ink-faint)]">
                    1–5 spec model
                  </span>
                </th>
                {bundles.map(({ racket, feel }, bIdx) => (
                  <td
                    key={racket.id}
                    className={`bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top border-b border-[var(--border)] ${
                      bIdx < bundles.length - 1 ? "border-r" : ""
                    }`}
                  >
                    <FeelBars
                      scores={{
                        power: feel.power,
                        control: feel.control,
                        manoeuvrability: feel.manoeuvrability,
                        comfort: feel.comfort,
                        grip: feel.grip,
                      }}
                      compact
                    />
                    <div className="mt-2.5 text-xs font-semibold text-[var(--ink)]">
                      {feel.touch ? (
                        formatTouch(feel.touch)
                      ) : (
                        <span className="italic font-normal text-[var(--ink-faint)]">
                          Touch: not published
                        </span>
                      )}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Feel Words Row */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 w-[92px] max-w-[96px] sm:w-44 sm:max-w-none bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)] border-b border-r border-[var(--border)]"
                >
                  Feel words
                  <span className="mt-1 block font-normal normal-case tracking-normal text-[10px] sm:text-[11px] text-[var(--ink-faint)]">
                    Proxies
                  </span>
                </th>
                {bundles.map(({ racket, feelWords }, bIdx) => (
                  <td
                    key={racket.id}
                    className={`bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top border-b border-[var(--border)] ${
                      bIdx < bundles.length - 1 ? "border-r" : ""
                    }`}
                  >
                    <div className="space-y-2">
                      {FEEL_WORD_KEYS.map((w) => {
                        const score = feelWords[w];
                        return (
                          <div key={w} className="flex items-center justify-between gap-2 text-xs">
                            <FeelWordTooltip word={w} inlineLabel={FEEL_WORDS[w].label} />
                            <span className="font-mono-num font-semibold text-[var(--ink)] shrink-0">
                              {score == null ? (
                                <span className="font-sans italic font-normal text-[11px] text-[var(--ink-faint)]">
                                  Not published
                                </span>
                              ) : (
                                `${Math.round(score * 100)}%`
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Audience Row */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 w-[92px] max-w-[96px] sm:w-44 sm:max-w-none bg-[var(--bg-elevated)] p-2.5 sm:p-4 text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)] border-b border-r border-[var(--border)]"
                >
                  Audience
                </th>
                {bundles.map(({ racket }, bIdx) => (
                  <td
                    key={racket.id}
                    className={`bg-[var(--bg-elevated)] p-2.5 sm:p-4 font-medium text-[var(--ink)] border-b border-[var(--border)] ${
                      bIdx < bundles.length - 1 ? "border-r" : ""
                    }`}
                  >
                    {AUDIENCE_LABEL[racket.audience]}
                  </td>
                ))}
              </tr>

              {/* Every Spec with provenance, unknowns, and interactive conflict popovers */}
              {SPEC_ORDER.map((specKey) => (
                <tr key={specKey}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 w-[92px] max-w-[96px] sm:w-44 sm:max-w-none bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)] border-b border-r border-[var(--border)] break-words"
                  >
                    {SPEC_LABELS[specKey]}
                  </th>
                  {bundles.map(({ racket }, bIdx) => {
                    const sourced = racket.specs[specKey] as Sourced<unknown>;
                    const isUnknown = sourced.value == null;
                    const conflictEntry = getSpecConflictEntry(specKey, racket.specs[specKey]);
                    const hasConflict = Boolean(conflictEntry);

                    return (
                      <td
                        key={racket.id}
                        className={`p-2.5 sm:p-4 align-top border-b border-[var(--border)] ${
                          bIdx < bundles.length - 1 ? "border-r" : ""
                        } ${hasConflict ? "bg-[var(--amber-soft)]/50" : "bg-[var(--bg-elevated)]"}`}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-semibold ${
                              isUnknown ? "italic text-[var(--ink-faint)]" : "text-[var(--ink)]"
                            }`}
                          >
                            {formatSpecValue(specKey, sourced.value)}
                          </span>
                          {conflictEntry && (
                            <ConflictPopover entries={[conflictEntry]} compact />
                          )}
                        </div>

                        {!isUnknown && (sourced.source || sourced.checked) && (
                          <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] sm:text-[11px] text-[var(--ink-faint)]">
                            {sourced.url ? (
                              <a
                                href={sourced.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[var(--accent)] hover:underline"
                              >
                                {sourced.source ?? "Source"}
                                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                              </a>
                            ) : (
                              <span>{sourced.source}</span>
                            )}
                            {sourced.checked && <span>· {formatDateUk(sourced.checked)}</span>}
                            {sourced.confidence && (
                              <span className="hidden sm:inline">
                                · {CONFIDENCE_LABEL[sourced.confidence]}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Prices Row */}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 w-[92px] max-w-[96px] sm:w-44 sm:max-w-none bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)] border-r border-[var(--border)] rounded-bl-3xl"
                >
                  Prices
                </th>
                {bundles.map(({ racket }, bIdx) => {
                  // UK GBP prices only in compare (Euro brand list prices belong only on detail page)
                  const ukPrices = sortPricesForDisplay(racket.prices.filter((p) => p.priceGbp != null));
                  return (
                    <td
                      key={racket.id}
                      className={`bg-[var(--bg-elevated)] p-2.5 sm:p-4 align-top ${
                        bIdx < bundles.length - 1
                          ? "border-r border-[var(--border)]"
                          : "rounded-br-3xl"
                      }`}
                    >
                      {ukPrices.length === 0 ? (
                        <span className="italic text-xs text-[var(--ink-faint)]">
                          No UK GBP price
                        </span>
                      ) : (
                        <ul className="space-y-2">
                          {ukPrices.map((p, idx) => (
                            <li
                              key={`${p.retailerId}-${idx}`}
                              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <RetailerLink
                                  url={p.url}
                                  retailerId={p.retailerId}
                                  className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] hover:text-[var(--accent)] truncate"
                                >
                                  {p.retailer}
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                </RetailerLink>
                                <span className="font-mono-num font-bold text-[var(--ink)] shrink-0">
                                  {formatPriceGbp(p.priceGbp)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[var(--ink-faint)]">
                                <span>
                                  {p.inStock ? "In stock" : "Out of stock"} ·{" "}
                                  {formatDateUk(p.checked)}
                                </span>
                                <ShipsFromBadge shipsFrom={p.shipsFrom} />
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        <PriceDisclosure
          prices={bundles.flatMap(({ racket }) => racket.prices)}
          className="mt-3 text-xs text-[var(--ink-muted)]"
        />
        </>
      )}
    </div>
  );
}
