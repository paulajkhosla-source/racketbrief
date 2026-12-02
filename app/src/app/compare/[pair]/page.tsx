import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Scale } from "lucide-react";
import type { Racket } from "@engine/types";
import { feel } from "@engine/feel";
import { bestPrice } from "@engine/engine";
import { getCatalogue } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { getComparePairs } from "@/lib/seo";
import { compareFacts } from "@/lib/compareFacts";
import { buildItemListJsonLd, racketName } from "@/lib/jsonld";
import { absUrl, pageMetadata } from "@/lib/site";
import {
  AXIS_LABEL,
  formatDateUk,
  formatPriceGbp,
  formatSpecValue,
  formatTouch,
  formatWeight,
} from "@/lib/format";
import { AXES } from "@engine/engine";
import { RacketPhoto } from "@/components/RacketPhoto";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getComparePairs().map((p) => ({ pair: p.slug }));
}

function find(slug: string) {
  return getComparePairs().find((p) => p.slug === slug);
}

const title = (a: Racket, b: Racket) => `${a.brand} ${a.model} vs ${b.brand} ${b.model}`;

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair } = await params;
  const p = find(pair);
  if (!p) return { title: "Comparison not found" };
  const pa = bestPrice(p.a)?.priceGbp, pb = bestPrice(p.b)?.priceGbp;
  const prices = pa != null && pb != null ? ` UK prices from ${formatPriceGbp(pa)} and ${formatPriceGbp(pb)}.` : "";
  return pageMetadata({
    title: `${title(p.a, p.b)}: Specs, Feel and UK Price`,
    description: `${racketName(p.a)} against ${racketName(p.b)}: published specs side by side, estimated feel scores and what differs.${prices} Checked ${formatDateUk(getCatalogue().generatedAt)}.`,
    path: `/compare/${p.slug}`,
  });
}

export default async function ComparePairPage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const p = find(pair);
  if (!p) notFound();
  const { a, b } = p;
  const manifest = getImageManifest();
  const fa = feel(a), fb = feel(b);
  const facts = compareFacts(a, b);
  const bpa = bestPrice(a), bpb = bestPrice(b);

  const rows: { label: string; va: string; vb: string }[] = [
    { label: "Shape", va: formatSpecValue("shape", a.specs.shape.value), vb: formatSpecValue("shape", b.specs.shape.value) },
    { label: "Balance", va: formatSpecValue("balance", a.specs.balance.value), vb: formatSpecValue("balance", b.specs.balance.value) },
    { label: "Weight", va: formatWeight(a.specs.weightMin.value, a.specs.weightMax.value), vb: formatWeight(b.specs.weightMin.value, b.specs.weightMax.value) },
    { label: "Face material", va: formatSpecValue("face", a.specs.face.value), vb: formatSpecValue("face", b.specs.face.value) },
    { label: "Carbon weave", va: formatSpecValue("carbonK", a.specs.carbonK.value), vb: formatSpecValue("carbonK", b.specs.carbonK.value) },
    { label: "Core", va: formatSpecValue("core", a.specs.core.value), vb: formatSpecValue("core", b.specs.core.value) },
    { label: "Surface finish", va: formatSpecValue("surface", a.specs.surface.value), vb: formatSpecValue("surface", b.specs.surface.value) },
    { label: "Intended level", va: formatSpecValue("level", a.specs.level.value), vb: formatSpecValue("level", b.specs.level.value) },
    { label: "Touch", va: formatTouch(fa.touch), vb: formatTouch(fb.touch) },
    ...AXES.map((k) => ({ label: `${AXIS_LABEL[k]} (est. /5)`, va: String(fa[k]), vb: String(fb[k]) })),
    { label: "Best UK in-stock price", va: formatPriceGbp(bpa?.priceGbp), vb: formatPriceGbp(bpb?.priceGbp) },
  ];

  const cards = [a, b];
  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)] overflow-x-clip">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs
          crumbs={[
            { name: "Home", path: "/" },
            { name: "UK padel racket guides", path: "/best" },
            { name: title(a, b), path: `/compare/${p.slug}` },
          ]}
        />
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Head to head · prices checked {formatDateUk(getCatalogue().generatedAt)}
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">{title(a, b)}</h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)]">
            Both are {a.year} {formatSpecValue("shape", a.specs.shape.value).toLowerCase()} rackets within about a quarter of each other on UK price.
            Everything below is a published spec or a dated UK price. Anything not published is marked as such, never guessed.
          </p>
        </header>

        <section className="grid grid-cols-2 gap-4" aria-label="The two rackets">
          {cards.map((r) => (
            <Link key={r.id} href={`/rackets/${r.id}`} className="flex flex-col items-center gap-2 rounded-2xl rb-card p-4 text-center hover:-translate-y-0.5">
              <RacketPhoto brand={r.brand} model={r.model} year={r.year} photo={manifest.byId.get(r.id) ?? null} variant="card" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faint)]">{r.brand} · {r.year}</span>
              <span className="font-display text-lg font-extrabold text-[var(--ink)]">{r.model}</span>
              <span className="text-xs font-semibold text-[var(--accent)]">Full specs and prices</span>
            </Link>
          ))}
        </section>

        {facts.length > 0 && (
          <section aria-labelledby="diff-heading" className="space-y-3 rounded-2xl rb-card p-5">
            <h2 id="diff-heading" className="font-display text-lg font-bold text-[var(--ink)]">What differs</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--ink-muted)]">
              {facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="specs-heading" className="space-y-3">
          <h2 id="specs-heading" className="font-display text-lg font-bold text-[var(--ink)]">Specs side by side</h2>
          <div className="overflow-x-auto rounded-2xl rb-card">
            <table className="w-full min-w-[480px] text-sm">
              <caption className="sr-only">{title(a, b)} specification comparison</caption>
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                  <th scope="col" className="px-4 py-3 font-semibold">Spec</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{a.brand} {a.model}</th>
                  <th scope="col" className="px-4 py-3 font-semibold">{b.brand} {b.model}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-b border-[var(--border)] last:border-0">
                    <th scope="row" className="px-4 py-2.5 text-left font-medium text-[var(--ink-muted)]">{r.label}</th>
                    <td className="px-4 py-2.5 text-[var(--ink)]">{r.va}</td>
                    <td className="px-4 py-2.5 text-[var(--ink)]">{r.vb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-faint)]">
            Feel scores are estimates worked out from published materials and geometry by{" "}
            <Link href="/how-we-rank" className="font-semibold text-[var(--accent)] hover:underline">our open rules</Link>
            , not measurements. Sources disagree on some specs; the full racket pages show each source.
          </p>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/compare?ids=${encodeURIComponent(`${a.id},${b.id}`)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-5 py-2.5 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
          >
            <Scale className="h-4 w-4" aria-hidden="true" />
            Open interactive compare
          </Link>
          <Link href="/best" className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)]">
            All UK guides
          </Link>
        </div>

        <JsonLd
          data={buildItemListJsonLd(
            title(a, b),
            cards.map((r) => ({ name: racketName(r), path: `/rackets/${r.id}` })),
            absUrl
          )}
        />
      </div>
    </div>
  );
}
