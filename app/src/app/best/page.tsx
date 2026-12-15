import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { getBrandPages, getComparePairs, getGuidePages } from "@/lib/seo";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { absUrl, pageMetadata } from "@/lib/site";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { ArrowUpRight } from "lucide-react";
import { getImageManifest } from "@/lib/images";
import { toCompareEntry } from "@/lib/compareEntry";
import { SimilarRacketPhoto } from "@/components/SimilarRacketPhoto";
import { GuideBand } from "@/components/GuideBand";
import { GuideIllustration } from "@/components/GuideIllustration";
import styles from "./guides.module.css";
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

  const manifest = getImageManifest();
  const leaders = pairs.slice(0, 4);
  const rest = pairs.slice(leaders.length);

  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <GuideBand
        title={<>UK padel racket <strong>buying guides</strong></>}
        crumbs={[{ name: "Home", path: "/" }, { name: "UK padel racket guides", path: "/best" }]}
        checked={formatDateUk(generatedAt)}
        art={<GuideIllustration />}
      >
        <Link href="/brands" className="rb-link py-2">Brands</Link>
        <a href="#comparisons" className="rb-link py-2">Head to head</a>
        <Link href="/how-we-rank" className="rb-link py-2">How we rank</Link>
      </GuideBand>
      <div className={styles.wrap}>
        {groups.map((g) => (
          <section key={g} aria-labelledby={`g-${g.replace(/\W+/g, "-")}`}>
            <h2 id={`g-${g.replace(/\W+/g, "-")}`}>{g}</h2>
            <ul className={styles.grid}>
              {guides.filter((guide) => guide.group === g).map((guide) => (
                <li key={guide.slug}>
                  <Link href={guide.path} prefetch={false} className={styles.guide}>
                    <span className={styles.art}><GuideIllustration page={guide} /></span>
                    <span className={styles.name}>
                      <span>
                        {guide.kind === "level" && <span className="sr-only">Best padel rackets for </span>}
                        {guide.navLabel}
                      </span>
                      <ArrowUpRight aria-hidden="true" />
                    </span>
                    <span className={styles.stats}>
                      {guide.total} in stock · from {formatPriceGbp(guide.priceFrom)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby="brands-heading">
          <h2 id="brands-heading">By brand</h2>
          <ul className="flex flex-wrap gap-2">
            {brands.map((b) => (
              <li key={b.slug}>
                <Link href={b.path} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] px-4 text-sm font-semibold hover:border-[var(--ink)]">
                  {b.navLabel} <span className="text-[var(--ink-muted)]">{b.total}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section id="comparisons" aria-labelledby="cmp-heading" className="scroll-mt-20">
          <h2 id="cmp-heading">Popular head-to-head comparisons</h2>
          <p className="mb-5 text-sm text-[var(--ink-muted)]">Same shape and year, similar UK prices.</p>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {leaders.map(({ a, b, slug }) => (
              <li key={slug}>
                <Link href={`/compare/${slug}`} prefetch={false} className={styles.pair}>
                  <div className={styles.duo} aria-hidden="true">
                    {[a, b].map((r) => (
                      <SimilarRacketPhoto key={r.id} entry={toCompareEntry({ ...r, photo: manifest.byId.get(r.id) ?? null })} className="h-full w-1/2" />
                    ))}
                  </div>
                  <span>{a.brand} {a.model} <span className="text-[var(--ink-muted)]">vs</span> {b.brand} {b.model}</span>
                </Link>
              </li>
            ))}
          </ul>
          {rest.length > 0 && (
            <details className="rb-details rb-details-block mt-6 border-y border-[var(--border-strong)]">
              <summary className="cursor-pointer py-4 font-semibold">{rest.length} more comparisons</summary>
              <ul className="grid gap-x-8 text-sm sm:grid-cols-2">
                {rest.map(({ a, b, slug }) => (
                  <li key={slug}>
                    <Link href={`/compare/${slug}`} prefetch={false} className="block py-3 hover:underline">
                      {a.brand} {a.model} <span className="text-[var(--ink-muted)]">vs</span> {b.brand} {b.model}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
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
