import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { Racket } from "@engine/types";
import { feel } from "@engine/feel";
import { bestPrice } from "@engine/engine";
import { preferredBuyOffer } from "@/lib/affiliate";
import type { RacketPhotoData } from "@/lib/photo";
import { BALANCE_SHORT, formatDateUk, formatPriceGbp, formatTouch, formatWeight, SHAPE_LABEL } from "@/lib/format";
import { RacketPhoto } from "./RacketPhoto";
import { RetailerLink } from "./RetailerLink";
import { ConfidenceBadge } from "./Badges";

/** One ranked racket on a landing page. Server component: plain links, no client state. */
export function LandingRacketRow({
  rank,
  racket,
  photo,
}: {
  rank: number;
  racket: Racket;
  photo: RacketPhotoData | null;
}) {
  const s = racket.specs;
  const f = feel(racket);
  const bp = bestPrice(racket);
  const buy = preferredBuyOffer(racket.prices) ?? bp;
  return (
    <li className="flex flex-col gap-4 rounded-2xl rb-card p-4 sm:flex-row sm:items-center sm:justify-between" data-testid="landing-row">
      <div className="flex min-w-0 items-start gap-3.5">
        <span className="w-8 shrink-0 pt-1 text-center font-mono-num text-sm font-extrabold text-[var(--ink)]">
          #{rank}
        </span>
        <Link href={`/rackets/${racket.id}`} className="shrink-0" aria-label={`${racket.brand} ${racket.model} details`}>
          <RacketPhoto brand={racket.brand} model={racket.model} year={racket.year} photo={photo} variant="sm" className="h-16 w-16" />
        </Link>
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <ConfidenceBadge confidence={f.confidence} />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faint)]">
              {racket.brand} {racket.year ? `· ${racket.year}` : ""}
            </span>
            <Link
              href={`/rackets/${racket.id}`}
              className="block truncate font-display text-lg font-extrabold text-[var(--ink)] hover:text-[var(--accent)]"
            >
              {racket.model}
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--ink-muted)]">
            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">
              {s.shape.value ? SHAPE_LABEL[s.shape.value] : "Shape: Not published"}
            </span>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">
              {s.balance.value ? BALANCE_SHORT[s.balance.value] : "Balance: Not published"}
            </span>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-mono-num">
              {formatWeight(s.weightMin.value, s.weightMax.value)}
            </span>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5">
              {f.touch ? formatTouch(f.touch) : "Touch: Not published"}
            </span>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-right">
          <div className="font-mono-num text-base font-extrabold text-[var(--ink)]">{formatPriceGbp(bp?.priceGbp)}</div>
          {bp && buy && buy !== bp ? (
            <>
              <div className="text-[11px] text-[var(--ink-muted)]">from {bp.retailer}</div>
              <RetailerLink
                url={buy.url}
                retailerId={buy.retailerId}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
              >
                {buy.retailer}
                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
              </RetailerLink>
            </>
          ) : bp ? (
            <RetailerLink
              url={bp.url}
              retailerId={bp.retailerId}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
            >
              {bp.retailer}
              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </RetailerLink>
          ) : null}
          {bp && <div className="font-mono-num text-[10px] text-[var(--ink-faint)]">Checked {formatDateUk(bp.checked)}</div>}
        </div>
        <Link
          href={`/rackets/${racket.id}`}
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
        >
          Full specs
        </Link>
      </div>
    </li>
  );
}
