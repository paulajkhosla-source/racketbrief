import React from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { getCatalogueReport, getSlimCatalogue } from "@/lib/catalogue";
import type { SlimRacket } from "@/lib/slim";
import { formatDateUk } from "@/lib/format";
import { HomeEntryCards } from "@/components/HomeEntryCards";
import { FilmHero } from "@/components/FilmHero";
import type { ReactNode } from "react";
import { HeroShowcase } from "@/components/HeroShowcase";
import { GbTop10 } from "@/components/GbTop10";
import { getGbDisplay, getGbTop10 } from "@/lib/gbTop10";
import { ShapeStory } from "@/components/ShapeStory";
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

/** `partnership` is set only by /7op and adds the club strip under the hero. */
export default function HomePage({ partnership }: { partnership?: ReactNode } = {}) {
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

  const players = [...gbShown.men, ...gbShown.women];
  const photos = Object.fromEntries(players.flatMap(({ catalogueId }) =>
    catalogueId ? [[catalogueId, cat.items.find((item) => item.id === catalogueId)?.photo ?? null]] : []
  ));

  return (
    <div className="bg-white dark:bg-[var(--bg)]">
      <FilmHero count={report.rackets} />
      {partnership}

      <section id="find-options" aria-labelledby="ways-in-heading"
        className="mx-auto max-w-[77.5rem] scroll-mt-16 px-5 py-7 lg:py-8">
        <h2 id="ways-in-heading" className="mb-5 font-display text-[clamp(1.4rem,7.5vw,2.5rem)] leading-none font-extrabold tracking-[-.04em] lg:mb-7">
          Four ways to a shortlist
        </h2>
        <HomeEntryCards />
      </section>

      <section aria-label="Catalogue facts" className="border-y border-[var(--border)]">
        <div className="mx-auto flex max-w-[77.5rem] flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-[var(--ink-muted)] sm:text-sm">
          <div className="flex flex-wrap gap-x-4 gap-y-2 sm:gap-x-8">
            <span><b>{report.rackets}</b> rackets</span>
            <span><b>{report.brands}</b> brands</span>
            <span>{cat.isSample ? "Sample catalogue" : <>UK prices checked <b>{checkedDate}</b></>}</span>
          </div>
          <Link href="/disclosure" className="inline-flex items-center gap-1.5 font-semibold hover:underline">
            <ShieldCheck size={17} aria-hidden="true" />No brand pays to be listed
          </Link>
        </div>
      </section>

      {showcase.length > 0 && (
        <section aria-labelledby="daily-heading" className="mx-auto max-w-[77.5rem] px-5 py-10 sm:py-16">
          <h2 id="daily-heading" className="mb-6 font-display text-3xl font-extrabold tracking-[-.04em] sm:text-5xl">
            Today’s selection
          </h2>
          <HeroShowcase showcase={showcase} />
        </section>
      )}

      <section aria-labelledby="gb-top10-heading" className="mx-auto max-w-[77.5rem] px-5 pb-12 sm:pb-16">
        <h2 id="gb-top10-heading" className="mb-6 text-balance font-display text-3xl leading-tight font-extrabold tracking-[-.04em] sm:text-5xl">
          What GB&apos;s top players use
        </h2>
        <GbTop10
          men={gbShown.men}
          women={gbShown.women}
          photos={photos}
          rankingDateLabel={formatDateUk(gb.ranking.rankingDate)}
          rankingSourceUrl={gb.ranking.sourceUrl}
          basis={gb.ranking.basis}
        />
      </section>

      <ShapeStory />

      <section aria-labelledby="guides-heading" className="mx-auto max-w-[77.5rem] px-5 pb-10">
        <h2 id="guides-heading" className="mb-5 font-display text-3xl font-extrabold tracking-[-.04em] sm:text-5xl">
          Padel in plain English
        </h2>
        <ul className="grid grid-cols-2 gap-x-5 sm:grid-cols-3 sm:gap-x-10">
          {guides.slice(0, 6).map((g) => (
            <li key={g.slug}>
              <Link href={g.path} prefetch={false} className="flex items-center justify-between gap-2 border-t border-[var(--border-strong)] py-4 text-sm font-semibold hover:text-[var(--accent)] sm:text-lg">
                {g.navLabel}<ArrowUpRight aria-hidden="true" size={17} />
              </Link>
            </li>
          ))}
        </ul>
        <details className="rb-details mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-[var(--ink-muted)]">More guides and brands</summary>
          <ul className="mt-3 flex flex-wrap gap-4">
            {[...guides.slice(6), ...brandPages].map((g) => (
              <li key={g.path}><Link href={g.path} className="rb-link">{g.navLabel}</Link></li>
            ))}
            <li><Link href="/best" className="rb-link">All guides</Link></li>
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
