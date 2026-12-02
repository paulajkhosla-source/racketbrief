import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { getBrandPages, getComparePairs, getGuidePages } from "@/lib/seo";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { absUrl, pageMetadata } from "@/lib/site";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

export const metadata: Metadata = pageMetadata({
  title: "UK Padel Racket Buying Guides",
  description:
    "Ranked UK padel racket guides by level, budget, shape and feel, plus brand pages and head-to-head comparisons. Dated UK prices; unknown specs marked, never guessed.",
  path: "/best",
});

export default function GuidesHubPage() {
  const guides = getGuidePages();
  const brands = getBrandPages();
  const pairs = getComparePairs();
  const { generatedAt } = getCatalogue();
  const groups = [...new Set(guides.map((g) => g.group))];

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "UK padel racket guides", path: "/best" }]} />
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Prices checked {formatDateUk(generatedAt)}
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">UK padel racket buying guides</h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)]">
            Every list is ranked by the same open rules as the finder, built from published specs and dated UK prices. Nobody pays
            to be listed, and anything a brand or shop doesn&apos;t publish is marked, not guessed.
          </p>
        </header>

        {groups.map((g) => (
          <section key={g} aria-labelledby={`g-${g.replace(/\W+/g, "-")}`} className="space-y-3">
            <h2 id={`g-${g.replace(/\W+/g, "-")}`} className="font-display text-xl font-bold text-[var(--ink)]">{g}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {guides.filter((x) => x.group === g).map((x) => (
                <li key={x.slug}>
                  <Link href={x.path} className="flex h-full flex-col gap-1 rounded-2xl rb-card p-4 hover:-translate-y-0.5">
                    <span className="font-display text-base font-bold text-[var(--ink)]">{x.h1.replace(/ \(UK\)$/, "")}</span>
                    <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                      {x.total} in stock · from {formatPriceGbp(x.priceFrom)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section aria-labelledby="brands-heading" className="space-y-3">
          <h2 id="brands-heading" className="font-display text-xl font-bold text-[var(--ink)]">By brand</h2>
          <ul className="flex flex-wrap gap-2">
            {brands.map((b) => (
              <li key={b.slug}>
                <Link href={b.path} className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40">
                  {b.navLabel} <span className="font-mono-num text-[var(--ink-faint)]">{b.total}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="comparisons" aria-labelledby="cmp-heading" className="space-y-3">
          <h2 id="cmp-heading" className="font-display text-xl font-bold text-[var(--ink)]">Popular head-to-head comparisons</h2>
          <p className="max-w-3xl text-sm text-[var(--ink-muted)]">
            Same model year, same shape, from different brands, within about a quarter of each other on UK price.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {pairs.map((p) => (
              <li key={p.slug}>
                <Link href={`/compare/${p.slug}`} className="block rounded-xl rb-card px-3.5 py-2.5 text-sm text-[var(--ink)] hover:border-[var(--ink)]/30">
                  {p.a.brand} {p.a.model} <span className="text-[var(--ink-faint)]">vs</span> {p.b.brand} {p.b.model}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <JsonLd
          data={buildItemListJsonLd(
            "UK padel racket buying guides",
            [...guides, ...brands].map((g) => ({ name: g.h1, path: g.path })),
            absUrl
          )}
        />
      </div>
    </div>
  );
}
