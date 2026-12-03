import React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Eye, Scale, ShieldCheck } from "lucide-react";
import { getCatalogueReport, getSlimCatalogue } from "@/lib/catalogue";
import type { SlimRacket } from "@/lib/slim";
import { formatDateUk, SHAPE_LABEL } from "@/lib/format";
import { HomeEntryCards } from "@/components/HomeEntryCards";
import { HeroShowcase } from "@/components/HeroShowcase";
import { GbTop10 } from "@/components/GbTop10";
import { getGbDisplay, getGbTop10 } from "@/lib/gbTop10";
import { RacketVisual } from "@/components/RacketVisual";
import { CountUp } from "@/components/CountUp";
import { CourtLinesHero } from "@/components/CourtLinesHero";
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
  const showcase = pickDailyShowcase(cat.items, `${cat.generatedAt}|${todayUtc}`);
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
      <CourtLinesHero />

      {/* Showpiece Hero — headline + CTA + glowing racket visible in first viewport on mobile & desktop */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6 sm:pb-12 sm:pt-14">
        <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1 text-[11px] sm:text-xs font-medium text-[var(--ink-muted)] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[var(--volt)] ring-2 ring-[var(--volt)]/30" />
              <span>Independent UK padel guide</span>
              <span className="text-[var(--ink-faint)]">·</span>
              <span className="font-mono-num text-[var(--ink)]">Rules choose, not sponsors</span>
            </div>

            <h1 className="font-display text-[2.55rem] font-extrabold leading-[0.95] tracking-[-0.04em] text-[var(--ink)] sm:text-6xl lg:text-[clamp(3.75rem,5.4vw,5.4rem)]">
              Find the right padel racket in{" "}
              <span className="relative inline-block">
                <span className="relative z-10">plain English.</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-1 -z-0 h-3 sm:h-4 rounded-sm bg-[var(--volt)]/70 dark:bg-[var(--volt)]/35"
                />
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-muted)] sm:text-lg">
              Tell us the racket you love, or how you play, and we&apos;ll tell you in plain
              English what to buy in the UK today, why it fits, and what you give up.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-0.5">
              <Link
                href="/#find-options"
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--volt)] px-5 py-3 sm:px-6 sm:py-3.5 text-sm font-bold text-[var(--volt-ink)] shadow-sm transition hover:bg-[var(--volt-hover)]"
              >
                Find my racket
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/rackets"
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 sm:px-5 sm:py-3.5 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--ink)]/35"
              >
                Browse {report.rackets} rackets
              </Link>
            </div>
          </div>

          {/* Right showpiece: large parallax hero racket + fanned 3-card stack */}
          <div className="lg:col-span-5">
            <HeroShowcase showcase={showcase} checkedDate={checkedDate} />
          </div>
        </div>
      </section>

      {/* What GB's top players use */}
      <section aria-labelledby="gb-top10-heading" className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-faint)]">
            Ranked British players
          </p>
          <h2 id="gb-top10-heading" className="mt-1 font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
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

      {/* Four ways in: first racket, upgrade quiz, like-my-racket, and upgrade check */}
      <section
        id="find-options"
        aria-labelledby="ways-in-heading"
        className="relative z-10 mx-auto max-w-6xl scroll-mt-24 px-4 py-8 sm:px-6"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-faint)]">
              Choose your starting point
            </p>
            <h2
              id="ways-in-heading"
              className="mt-1 font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl"
            >
              Three quick ways to a shortlist
            </h2>
          </div>
          <p className="text-sm text-[var(--ink-muted)]">
            Every recommendation is deterministic and shareable via its URL.
          </p>
        </div>

        <HomeEntryCards />

        <Link
          href="/upgrade"
          data-testid="home-upgrade-link"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl rb-card px-6 py-5 hover:-translate-y-0.5"
        >
          <span>
            <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">Upgrade check</span>
            <span className="block font-display text-lg font-bold text-[var(--ink)]">I have a racket and I&apos;m thinking of buying another</span>
            <span className="block text-sm text-[var(--ink-muted)]">See what changes: balance, weight, stiffness, sweet spot, power, control and price.</span>
          </span>
          <span className="text-sm font-bold text-[var(--accent)]">Check the upgrade →</span>
        </Link>
      </section>

      {/* Transparency / Catalogue Trust Strip powered by report.json */}
      <section aria-label="Catalogue facts" className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="rounded-3xl rb-card px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] px-2 text-sm font-bold text-[var(--ink)]">
                <CountUp value={report.rackets} />
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--ink)]">
                  <CountUp value={report.rackets} />{" "}
                  {report.rackets === 1 ? "racket" : "rackets"} tracked
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {report.withUkInStockPrice} with UK in-stock price
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-subtle)] px-2 text-sm font-bold text-[var(--ink)]">
                <CountUp value={report.brands} durationMs={550} />
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--ink)]">
                  {report.brands} {report.brands === 1 ? "brand" : "brands"}
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  Across {report.sourcesCount} public{" "}
                  {report.sourcesCount === 1 ? "source" : "sources"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--ink)]">
                  Prices checked on {checkedDate}
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {cat.isSample ? "Sample catalogue preview" : "Dated UK retailer snapshot"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--volt)] text-[var(--volt-ink)]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="text-sm font-semibold text-[var(--ink)]">
                  No brand pays to be listed
                </div>
                <Link
                  href="/disclosure"
                  className="text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Read our disclosure →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial pillars + Browse by shape */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-faint)]">
              Why trust a rules engine
            </p>
            <h2 className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
              Coach-like honesty, with all the working shown.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              Most racket guides recycle marketing copy. RacketBrief reads published geometry,
              materials and UK shop prices, applies a transparent scoring model, and shows every
              drawback alongside every strength.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/how-we-rank"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Inspect the feel rules &amp; weights
              </Link>
              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)] hover:underline"
              >
                <Scale className="h-4 w-4" aria-hidden="true" />
                Open side-by-side compare
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {shapes.map((s) => (
              <Link
                key={s.key}
                href={`/rackets?shape=${s.key}`}
                className="group flex flex-col items-center rounded-2xl rb-card rb-card-glow p-4 text-center hover:-translate-y-0.5"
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
                  className="transition-transform duration-200 group-hover:scale-105"
                />
                <span className="mt-3 font-display text-sm font-bold text-[var(--ink)]">
                  {SHAPE_LABEL[s.key]}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-faint)]">
                  Shape diagram
                </span>
                <span className="mt-1 text-[11px] leading-snug text-[var(--ink-muted)]">
                  {s.tagline}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Popular UK searches: internal links to the static buying guides */}
      <section aria-labelledby="guides-heading" className="relative z-10 mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-faint)]">UK buying guides</p>
          <h2 id="guides-heading" className="font-display text-2xl font-bold text-[var(--ink)] sm:text-3xl">
            Popular UK racket searches, answered from the data.
          </h2>
          <ul className="flex flex-wrap gap-2">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link
                  href={g.path}
                  className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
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
            <li>
              <Link href="/best" className="inline-block px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:underline">
                All guides and comparisons
              </Link>
            </li>
          </ul>
        </div>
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
