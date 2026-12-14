import React from "react";
import Link from "next/link";
import { ArrowUpRight, Eye, Scale, ShieldCheck } from "lucide-react";
import { getCatalogueReport, getSlimCatalogue } from "@/lib/catalogue";
import type { SlimRacket } from "@/lib/slim";
import { formatDateUk, SHAPE_LABEL } from "@/lib/format";
import { HomeEntryCards } from "@/components/HomeEntryCards";
import { FilmHero } from "@/components/FilmHero";
import { HeroShowcase } from "@/components/HeroShowcase";
import { GbTop10 } from "@/components/GbTop10";
import { getGbDisplay, getGbTop10 } from "@/lib/gbTop10";
import { RacketVisual } from "@/components/RacketVisual";
import type { Shape } from "@engine/types";
import type { Metadata } from "next";
import { getBrandPages, getGuidePages } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { SITE_NAME, absUrl, pageMetadata } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "RacketBrief — Plain-English UK Padel Racket Finder",
    description:
      "Tell us the padel racket you love, or how you play, and we'll tell you in plain English what to buy in the UK today, why, and what you give up. Dated UK prices, open ranking rules.",
    path: "/",
  }),
  title: { absolute: "RacketBrief — Plain-English UK Padel Racket Finder" },
};

function dayHash(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Picks 3 featured rackets for the Home showpiece deck:
 * - Strongly prefers 2026/2027 models with a real product photo, high confidence, and UK in-stock price
 * - Prefers 3 different brands where available, rotating deterministically per day
 */
function pickDailyShowcase(items: SlimRacket[], dateSeed: string): SlimRacket[] {
  const withPhotoCurrent = items.filter(
    (r) =>
      r.photo != null &&
      (r.year === 2026 || r.year === 2027) &&
      r.ukInStock &&
      r.confidence === "high"
  );
  const withPhotoAnyCurrent = items.filter(
    (r) => r.photo != null && (r.year === 2026 || r.year === 2027) && r.ukInStock
  );
  const withPhotoAny = items.filter((r) => r.photo != null && r.ukInStock);
  const idealNoPhoto = items.filter(
    (r) => (r.year === 2026 || r.year === 2027) && r.confidence === "high" && r.ukInStock
  );

  const pool =
    withPhotoCurrent.length >= 3
      ? withPhotoCurrent
      : withPhotoAnyCurrent.length >= 3
        ? withPhotoAnyCurrent
        : withPhotoAny.length >= 3
          ? withPhotoAny
          : idealNoPhoto.length >= 3
            ? idealNoPhoto
            : items;

  const byBrand = new Map<string, SlimRacket[]>();
  for (const r of pool) {
    const list = byBrand.get(r.brand) ?? [];
    list.push(r);
    byBrand.set(r.brand, list);
  }

  const brands = [...byBrand.keys()].sort((a, b) => a.localeCompare(b));
  const seed = dayHash(dateSeed);
  const picked: SlimRacket[] = [];
  const usedShapes = new Set<string>();

  if (brands.length >= 3) {
    const startBrandIdx = seed % brands.length;
    for (let step = 0; step < brands.length && picked.length < 3; step++) {
      const b = brands[(startBrandIdx + step * 3) % brands.length];
      const candidates = [...(byBrand.get(b) ?? [])].sort(
        (x, y) =>
          Number(Boolean(y.photo)) - Number(Boolean(x.photo)) ||
          (y.year ?? 0) - (x.year ?? 0) ||
          x.id.localeCompare(y.id)
      );
      if (!candidates.length) continue;
      const rotated = candidates.map((_, i) => candidates[(seed + i) % candidates.length]);
      const distinctShape = rotated.find((c) => c.shape && !usedShapes.has(c.shape));
      const choice = distinctShape ?? rotated[0];
      if (choice.shape) usedShapes.add(choice.shape);
      picked.push(choice);
    }
  }

  if (picked.length < 3) {
    const sorted = [...pool].sort(
      (x, y) =>
        Number(Boolean(y.photo)) - Number(Boolean(x.photo)) ||
        (y.year ?? 0) - (x.year ?? 0) ||
        x.id.localeCompare(y.id)
    );
    for (let i = 0; i < sorted.length && picked.length < 3; i++) {
      const r = sorted[(seed + i) % sorted.length];
      if (picked.some((p) => p.id === r.id)) continue;
      picked.push(r);
    }
  }

  return picked;
}

export default function HomePage() {
  const guides = getGuidePages().filter((g) => ["best-padel-rackets-for-beginners","best-padel-rackets-for-intermediate-players","best-padel-rackets-for-advanced-players","best-padel-rackets-under-100","best-padel-rackets-100-to-200","best-padel-rackets-over-200","best-padel-rackets-for-sore-arms","best-lightweight-padel-rackets","2026-padel-rackets-in-stock-uk","2027-padel-rackets-in-stock-uk"].includes(g.slug));
  const brandPages = getBrandPages().sort((a, b) => b.total - a.total).slice(0, 6);
  const cat = getSlimCatalogue();
  const report = getCatalogueReport();
  const checkedDate = formatDateUk(report.lastRunDate);
  const todayUtc = new Date().toISOString().slice(0, 10);
  const showcase = pickDailyShowcase(cat.items, `${cat.generatedAt}|${todayUtc}`).map(
    ({ id, brand, model, year, shape, bestPriceGbp, photo }) => ({ id, brand, model, year, shape, bestPriceGbp, photo })
  );
  const gb = getGbTop10();
  const gbShown = getGbDisplay();

  const shapes: { key: Shape; tagline: string }[] = [
    { key: "round", tagline: "Biggest sweet spot, easiest control" },
    { key: "teardrop", tagline: "All-round balance for most club players" },
    { key: "hybrid", tagline: "Blended power with forgiving control" },
    { key: "diamond", tagline: "High sweet spot for big smashers" },
  ];

  return (
    <div className="court-mesh relative">
      <FilmHero count={report.rackets} />

      {/* Four ways in: first racket, upgrade quiz, like-my-racket, and upgrade check */}
      <section
        id="find-options"
        aria-labelledby="ways-in-heading"
        className="relative z-10 mx-auto max-w-6xl scroll-mt-16 px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="mb-5 sm:mb-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-faint)] sm:text-xs">
            Start here
          </p>
          <h2
            id="ways-in-heading"
            className="mt-2 scroll-mt-20 font-display text-3xl font-extrabold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl"
          >
            Four ways to a shortlist
          </h2>
        </div>

        <HomeEntryCards />

        <Link
          href="/upgrade"
          prefetch={false}
          data-testid="home-upgrade-link"
          className="group mt-4 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-[#0a1628] px-6 py-7 text-white transition hover:-translate-y-0.5 sm:mt-5 sm:px-9 sm:py-8 dark:border dark:border-[var(--border-strong)] dark:bg-[var(--bg-elevated)]"
        >
          <span className="space-y-1.5">
            <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#ccff33] sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ccff33]" aria-hidden="true" />
              Upgrade check
            </span>
            <span className="block font-display text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">
              Thinking of another racket?
            </span>
            <span className="block text-sm text-white/75">Compare specs, feel and UK price side by side.</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#ccff33] px-5 py-3 text-sm font-bold text-[#070d19] transition group-hover:bg-[#d8ff61]">
            Check the upgrade
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      </section>

      {/* Catalogue facts strip */}
      <section aria-label="Catalogue facts" className="relative z-10 border-y border-[var(--border)] bg-[var(--bg-elevated)]/60">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-5 px-4 py-6 sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-[var(--border)]">
          <div className="lg:pr-6">
            <dt className="sr-only">Rackets tracked</dt>
            <dd className="font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
              <span className="font-mono-num">{report.rackets}</span>
            </dd>
            <dd className="mt-0.5 text-xs font-medium text-[var(--ink-muted)]">
              rackets · {report.withUkInStockPrice} with a UK price
            </dd>
          </div>
          <div className="lg:px-6">
            <dt className="sr-only">Brands</dt>
            <dd className="font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
              <span className="font-mono-num">{report.brands}</span>
            </dd>
            <dd className="mt-0.5 text-xs font-medium text-[var(--ink-muted)]">
              brands · {report.sourcesCount} public {report.sourcesCount === 1 ? "source" : "sources"}
            </dd>
          </div>
          <div className="lg:px-6">
            <dt className="sr-only">Price snapshot</dt>
            <dd className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
              {checkedDate}
            </dd>
            <dd className="mt-0.5 text-xs font-medium text-[var(--ink-muted)]">
              {cat.isSample ? "Sample catalogue preview" : "UK prices checked"}
            </dd>
          </div>
          <div className="lg:pl-6">
            <dt className="sr-only">Editorial policy</dt>
            <dd className="flex items-start gap-2 font-display text-lg font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)] sm:text-xl lg:pt-1">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ink)]" aria-hidden="true" />
              No brand pays to be listed
            </dd>
            <dd className="mt-1 text-xs">
              <Link href="/disclosure" className="rb-link font-semibold text-[var(--ink)]">
                Our disclosure
              </Link>
            </dd>
          </div>
        </dl>
      </section>

      {showcase.length > 0 && (
        <section aria-labelledby="daily-heading" className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-12 sm:px-6 md:grid-cols-2 sm:py-20">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-faint)] sm:text-xs">
              From the UK catalogue
            </p>
            <h2 id="daily-heading" className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] sm:text-5xl">
              Today’s selection
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
              Three rackets from different brands where possible. Select one to see its shape and UK price.
            </p>
          </div>
          <HeroShowcase showcase={showcase} checkedDate={checkedDate} />
        </section>
      )}

      {/* What GB's top players use */}
      <section
        aria-labelledby="gb-top10-heading"
        className="relative z-10 mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20"
      >
        <div className="mb-6 sm:mb-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-faint)] sm:text-xs">
            Ranked British players
          </p>
          <h2 id="gb-top10-heading" className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
            What GB&apos;s top players use
          </h2>
        </div>
        <GbTop10
          men={gbShown.men}
          women={gbShown.women}
          rankingDateLabel={formatDateUk(gb.ranking.rankingDate)}
          rankingSourceUrl={gb.ranking.sourceUrl}
          basis={gb.ranking.basis}
        />
      </section>

      {/* Browse by shape */}
      <section aria-labelledby="shapes-heading" className="relative z-10 mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-faint)] sm:text-xs">
              Browse by shape
            </p>
            <h2 id="shapes-heading" className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] text-[var(--ink)] sm:text-5xl">
              Four shapes, four feels.
            </h2>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/how-we-rank" className="rb-link inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)]">
              <Eye className="h-4 w-4" aria-hidden="true" />
              How we rank
            </Link>
            <Link href="/compare" className="rb-link inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)]">
              <Scale className="h-4 w-4" aria-hidden="true" />
              Compare
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {shapes.map((s) => (
            <Link
              key={s.key}
              href={`/rackets?shape=${s.key}`}
              className="group flex flex-col items-center rounded-3xl rb-card rb-card-glow px-4 pb-5 pt-6 text-center hover:-translate-y-0.5"
            >
              <RacketVisual
                id={`shape-showcase-${s.key}`}
                brand={
                  s.key === "round"
                    ? "HEAD"
                    : s.key === "diamond"
                      ? "Bullpadel"
                      : s.key === "hybrid"
                        ? "StarVie"
                        : "NOX"
                }
                model={SHAPE_LABEL[s.key]}
                shape={s.key}
                surface={
                  s.key === "diamond"
                    ? "rough_3d"
                    : s.key === "teardrop"
                      ? "rough_sand"
                      : "smooth"
                }
                face={s.key === "round" ? "hybrid" : "carbon"}
                size="sm"
                className="transition-transform duration-300 group-hover:scale-105"
              />
              <span className="mt-4 font-display text-lg font-extrabold tracking-[-0.02em] text-[var(--ink)]">
                {SHAPE_LABEL[s.key]}
              </span>
              <span className="mt-0.5 text-xs text-[var(--ink-muted)]">{s.tagline}</span>
            </Link>
          ))}
        </div>

        <details className="rb-details mt-5 max-w-2xl text-sm text-[var(--ink-muted)]">
          <summary className="cursor-pointer font-semibold text-[var(--ink)]">Why trust a rules engine?</summary>
          <p className="mt-2 leading-relaxed">
            Most racket guides recycle marketing copy. RacketBrief reads published geometry,
            materials and UK shop prices, applies a transparent scoring model, and shows every
            drawback alongside every strength. Every recommendation is deterministic and
            shareable via its URL.
          </p>
        </details>
      </section>

      {/* Popular UK searches: internal links to the static buying guides */}
      <section aria-labelledby="guides-heading" className="relative z-10 mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
        <h2 id="guides-heading" className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-3xl">
          Popular UK searches
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {guides.slice(0, 6).map((g) => (
            <li key={g.slug}>
              <Link
                href={g.path}
                className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--ink)]/40"
              >
                {g.h1.replace(/ \(UK\)$/, "").replace(/^Best padel rackets /, "Best ")}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/best" className="rb-link inline-block px-3 py-2 text-sm font-semibold text-[var(--ink)]">
              All guides
            </Link>
          </li>
        </ul>
        <details className="rb-details mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-[var(--ink-muted)]">More guides and brands</summary>
          <ul className="mt-3 flex flex-wrap gap-2">
            {guides.slice(6).map((g) => (
              <li key={g.slug}>
                <Link
                  href={g.path}
                  className="inline-block rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  {g.h1.replace(/ \(UK\)$/, "")}
                </Link>
              </li>
            ))}
            {brandPages.map((b) => (
              <li key={b.slug}>
                <Link
                  href={b.path}
                  className="inline-block rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  {b.navLabel}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: absUrl("/"),
          inLanguage: "en-GB",
          description: "Independent plain-English UK padel racket finder with dated UK prices and open ranking rules.",
        }}
      />
    </div>
  );
}
