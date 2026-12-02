import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Info } from "lucide-react";
import { absUrl, pageMetadata } from "@/lib/site";
import { getBalls, getBallPhotos } from "@/lib/balls";
import { toBallRow } from "@/lib/ballView";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { formatDateUk } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { BallBrowser } from "@/components/balls/BallBrowser";

export const metadata: Metadata = pageMetadata({
  title: "Compare UK Padel Balls: Speed, Durability, Price per Ball",
  description: "Every padel ball sold by our UK sources, compared on speed, durability evidence, approvals and lowest UK price per ball. Unknowns marked, never guessed.",
  path: "/balls",
});

export default function BallsPage() {
  const { balls, brands, generatedAt, guides } = getBalls();
  const photos = getBallPhotos();
  const rows = balls.map((b) => toBallRow(b, photos.get(b.id) ?? null));
  const approvals = [...new Set(rows.flatMap((r) => r.approvals))].sort();
  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Padel balls", path: "/balls" }]} />
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">New · prices checked {formatDateUk(generatedAt)}</p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">Padel balls compared</h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)]">
            {balls.length} ball models from {brands.length} brands, with the lowest UK in-stock price per ball. Speed and longevity come only
            from what a lab or the brand states (or a shop&apos;s own, non-template wording), and each score says which.
          </p>
          <p className="flex items-start gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Longevity is scored only from an independent lab test or the brand&apos;s own durability rating; &ldquo;long-lasting&rdquo; marketing copy is
              listed on each ball&apos;s page but never scored. Template shop speed labels such as &ldquo;Fast Padel Ball&rdquo; are shown as a low-confidence
              shop label but are not used for the speed score. Where there is nothing to go on we say &ldquo;Not enough data&rdquo;.{" "}
              <Link href="/disclosure" className="font-semibold text-[var(--accent)] hover:underline">Sources &amp; disclosure</Link>
            </span>
          </p>
          <ul className="flex flex-wrap gap-2 pt-1">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={g.path} className="inline-block rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  {g.h1.replace(/ \(UK\)$/, "")}
                </Link>
              </li>
            ))}
          </ul>
        </header>
        <BallBrowser rows={rows} brands={brands} approvals={approvals} />
        <JsonLd data={buildItemListJsonLd("UK padel balls", rows.map((r) => ({ name: r.name, path: `/balls/${r.id}` })), absUrl)} />
      </div>
    </div>
  );
}
