import React from "react";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { bestPrice } from "@engine/engine";
import { summaryOffers } from "@/lib/affiliate";
import type { LandingPage } from "@/lib/landing";
import { getLandingPages } from "@/lib/seo";
import { getImageManifest } from "@/lib/images";
import { buildItemListJsonLd, racketName } from "@/lib/jsonld";
import { absUrl } from "@/lib/site";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";
import { LandingRacketRow } from "./LandingRacketRow";
import { PriceDisclosure } from "./RetailerLink";

export const FEATURED = 15;
export const MORE_MAX = 45;

/** Shared body for guide (/best/*) and brand (/brands/*) landing pages. */
export function LandingView({ page, crumbs, generatedAt }: { page: LandingPage; crumbs: Crumb[]; generatedAt: string }) {
  const manifest = getImageManifest();
  const featured = page.ranked.slice(0, FEATURED).map(({ racket }) => ({
    racket,
    offers: summaryOffers(bestPrice(racket), racket.prices),
  }));
  const more = page.ranked.slice(FEATURED, FEATURED + MORE_MAX);
  const related = getLandingPages()
    .filter((p) => p.slug !== page.slug && (p.kind === "brand" ? page.kind === "brand" : p.group === page.group || p.kind === "budget"))
    .slice(0, 8);

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)] overflow-x-clip">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <PriceDisclosure prices={featured.flatMap((x) => x.offers)} />
        <Breadcrumbs crumbs={crumbs} />

        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            {page.kind === "brand" ? "Brand guide" : "UK buying guide"} · prices checked {formatDateUk(generatedAt)}
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">{page.h1}</h1>
          {page.intro.map((p) => (
            <p key={p} className="text-base leading-relaxed text-[var(--ink-muted)]">
              {p}
            </p>
          ))}
          <p className="flex items-start gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {page.basis}{" "}
              <Link href="/how-we-rank" className="font-semibold text-[var(--accent)] hover:underline">
                How we rank
              </Link>
              {" · "}
              <Link href="/disclosure" className="font-semibold text-[var(--accent)] hover:underline">
                Disclosure
              </Link>
            </span>
          </p>
        </header>

        <section aria-labelledby="ranked-heading" className="space-y-4">
          <h2 id="ranked-heading" className="font-display text-xl font-bold text-[var(--ink)]">
            Top {featured.length} of {page.total}, best first
          </h2>
          <ol className="space-y-3" aria-label={`Ranked ${page.h1}`}>
            {featured.map((x, i) => (
              <LandingRacketRow key={x.racket.id} rank={i + 1} racket={x.racket} offers={x.offers} photo={manifest.byId.get(x.racket.id) ?? null} />
            ))}
          </ol>
        </section>

        {more.length > 0 && (
          <section aria-labelledby="more-heading" className="space-y-3">
            <h2 id="more-heading" className="font-display text-lg font-bold text-[var(--ink)]">
              Next {more.length} in the ranking
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {more.map((x, i) => (
                <li key={x.racket.id}>
                  <Link
                    href={`/rackets/${x.racket.id}`}
                    className="flex items-baseline justify-between gap-3 rounded-xl rb-card px-3.5 py-2.5 text-sm hover:border-[var(--ink)]/30"
                  >
                    <span className="min-w-0 truncate text-[var(--ink)]">
                      <span className="font-mono-num text-xs text-[var(--ink-faint)]">#{FEATURED + i + 1}</span>{" "}
                      {racketName(x.racket)}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[var(--ink)]">{formatPriceGbp(x.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {page.total > FEATURED + more.length && (
              <p className="text-sm text-[var(--ink-muted)]">
                {page.total - FEATURED - more.length} more not shown here.
              </p>
            )}
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          <Link
            href={page.seeAllHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-5 py-2.5 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
          >
            Filter and sort all in the catalogue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/find/upgrade"
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)]"
          >
            Get a personal shortlist
          </Link>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="space-y-3">
            <h2 id="related-heading" className="font-display text-lg font-bold text-[var(--ink)]">
              More UK guides
            </h2>
            <ul className="flex flex-wrap gap-2">
              {related.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={p.path}
                    className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    {p.kind === "brand" ? `${p.navLabel} rackets` : p.h1.replace(/ \(UK\)$/, "")}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/best" className="inline-block rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:underline">
                  All guides
                </Link>
              </li>
            </ul>
          </section>
        )}

        <JsonLd
          data={buildItemListJsonLd(
            page.h1,
            featured.map((x) => ({ name: racketName(x.racket), path: `/rackets/${x.racket.id}` })),
            absUrl
          )}
        />
      </div>
    </div>
  );
}
