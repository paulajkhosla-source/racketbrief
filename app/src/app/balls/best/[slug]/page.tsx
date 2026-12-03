import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Info } from "lucide-react";
import { absUrl, pageMetadata } from "@/lib/site";
import { getBalls, getBallPhotos } from "@/lib/balls";
import { toBallRow, formatPerBall, type BallRow } from "@/lib/ballView";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { formatDateUk } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { BallPhoto } from "@/components/balls/BallPhoto";
import { ScoreChip } from "@/components/balls/ScoreChip";
import { RetailerLink, PriceDisclosure } from "@/components/RetailerLink";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getBalls().guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getBalls().guides.find((x) => x.slug === slug);
  if (!g) return { title: "Guide not found" };
  return pageMetadata({ title: g.title, description: g.description, path: g.path });
}

function Row({ rank, r }: { rank: number | null; r: BallRow }) {
  return (
    <li data-testid="ball-guide-row" className="flex items-center gap-3.5 rounded-2xl rb-card p-4">
      {rank != null && <span className="w-8 shrink-0 text-center font-mono-num text-sm font-extrabold text-[var(--ink)]">#{rank}</span>}
      <Link href={`/balls/${r.id}`} className="shrink-0" aria-label={`${r.name} details`}><BallPhoto src={r.photo} alt={r.name} cutout={r.photoCutout} className="h-16 w-16" /></Link>
      <div className="min-w-0 flex-1 space-y-1">
        <Link href={`/balls/${r.id}`} className="block truncate font-display text-lg font-extrabold text-[var(--ink)] hover:text-[var(--accent)]">{r.name}</Link>
        <div className="flex flex-wrap gap-1.5"><ScoreChip name="Speed" score={r.speed} /><ScoreChip name="Longevity" score={r.longevity} /></div>
        <p className="text-[11px] text-[var(--ink-muted)]">{r.speed.basis}</p>
      </div>
      <div className="shrink-0 text-right">
        <div className="font-mono-num text-base font-extrabold text-[var(--ink)]">{formatPerBall(r.perBall)}</div>
        {r.perBallUrl && r.perBallPrimaryUrl && r.perBallPrimaryRetailer ? (
          <>
            <div className="text-[11px] text-[var(--ink-muted)]">{r.perBallRetailer} · {r.perBallPack}</div>
            <RetailerLink url={r.perBallPrimaryUrl} retailerId={r.perBallPrimaryRetailerId ?? undefined} className="text-[11px] font-medium text-[var(--accent)] hover:underline">{r.perBallPrimaryRetailer}</RetailerLink>
          </>
        ) : r.perBallUrl ? (
          <RetailerLink url={r.perBallUrl} retailerId={r.perBallRetailerId ?? undefined} className="text-[11px] font-medium text-[var(--accent)] hover:underline">{r.perBallRetailer} · {r.perBallPack}</RetailerLink>
        ) : null}
      </div>
    </li>
  );
}

export default async function BallGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { guides, generatedAt } = getBalls();
  const g = guides.find((x) => x.slug === slug);
  if (!g) notFound();
  const photos = getBallPhotos();
  const ranked = g.ranked.map((b) => toBallRow(b, photos.get(b.id) ?? null));
  const also = g.alsoListed.map((b) => toBallRow(b, photos.get(b.id) ?? null));
  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Padel balls", path: "/balls" }, { name: g.h1.replace(/ \(UK\)$/, ""), path: g.path }]} />
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">UK ball guide · prices checked {formatDateUk(generatedAt)}</p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">{g.h1}</h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)]">{g.intro}</p>
          <p className="flex items-start gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{g.basis}</span>
          </p>
        </header>
        <PriceDisclosure
          prices={[...ranked, ...also].filter((r) => r.perBallUrl).map((r) => ({ url: r.perBallUrl!, retailerId: r.perBallRetailerId ?? undefined }))}
        />
        <ol className="space-y-3" aria-label={g.h1}>{ranked.map((r, i) => <Row key={r.id} rank={i + 1} r={r} />)}</ol>
        {also.length > 0 && (
          <section className="space-y-3" aria-labelledby="also-h">
            <h2 id="also-h" className="font-display text-lg font-bold text-[var(--ink)]">Brand durability ratings only (not independently tested, not ranked)</h2>
            <ul className="space-y-3">{also.map((r) => <Row key={r.id} rank={null} r={r} />)}</ul>
          </section>
        )}
        <div className="flex flex-wrap gap-2">
          <Link href="/balls" className="inline-flex rounded-xl bg-[var(--volt)] px-5 py-2.5 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]">Filter and sort all balls</Link>
          {guides.filter((x) => x.slug !== g.slug).map((x) => (
            <Link key={x.slug} href={x.path} className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)]">{x.h1.replace(/ \(UK\)$/, "")}</Link>
          ))}
        </div>
        <JsonLd data={buildItemListJsonLd(g.h1, ranked.map((r) => ({ name: r.name, path: `/balls/${r.id}` })), absUrl)} />
      </div>
    </div>
  );
}
