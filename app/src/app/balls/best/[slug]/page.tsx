import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { absUrl, pageMetadata } from "@/lib/site";
import { getBalls, getBallPhotos } from "@/lib/balls";
import { toBallRow } from "@/lib/ballView";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { formatDateUk } from "@/lib/format";
import { BallTrail, GuideBand } from "@/components/GuideBand";
import { BallCard } from "@/components/balls/BallCard";
import styles from "@/components/balls/balls.module.css";
import { JsonLd } from "@/components/JsonLd";
import { PriceDisclosure } from "@/components/RetailerLink";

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

export default async function BallGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { guides, generatedAt } = getBalls();
  const g = guides.find((x) => x.slug === slug);
  if (!g) notFound();
  const photos = getBallPhotos();
  const ranked = g.ranked.map((b) => toBallRow(b, photos.get(b.id) ?? null));
  const also = g.alsoListed.map((b) => toBallRow(b, photos.get(b.id) ?? null));
  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <GuideBand
        title={g.h1.replace(/ \(UK\)$/, "")}
        crumbs={[{ name: "Home", path: "/" }, { name: "Padel balls", path: "/balls" }, { name: g.h1.replace(/ \(UK\)$/, ""), path: g.path }]}
        checked={formatDateUk(generatedAt)}
        art={<BallTrail />}
      >
        <span>{ranked.length} ranked</span>
        <Link href="/balls" className="rb-link py-2">All balls</Link>
      </GuideBand>
      <div className={styles.wrap}>
        <details className="rb-details mb-3 max-w-2xl space-y-2 text-sm text-[var(--ink-muted)]">
          <summary className="cursor-pointer py-3 font-semibold">How we rank</summary>
          <p>{g.intro}</p>
          <p>{g.basis}</p>
        </details>
        <PriceDisclosure prices={[...ranked, ...also].flatMap((r) => r.offers)} className="mb-4 text-sm" />
        <ol className={styles.grid} aria-label={g.h1}>
          {ranked.map((r, i) => <BallCard key={r.id} rank={i + 1} row={r} priority={i === 0} />)}
        </ol>
        {also.length > 0 && (
          <section className="mt-8 space-y-4" aria-labelledby="also-h">
            <h2 id="also-h" className="font-display text-2xl font-extrabold">Unranked brand ratings</h2>
            <p className="text-sm text-[var(--ink-muted)]">No independent lab test for these models.</p>
            <ul className={styles.grid}>{also.map((r) => <BallCard key={r.id} row={r} priority={false} />)}</ul>
          </section>
        )}
        <div className="mt-8 flex flex-wrap gap-2">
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
