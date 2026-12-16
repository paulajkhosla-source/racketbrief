import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Scale } from "lucide-react";
import type { Racket } from "@engine/types";
import { feel } from "@engine/feel";
import { AXES, bestPrice } from "@engine/engine";
import { getCatalogue } from "@/lib/catalogue";
import { supportsAxis } from "@/lib/supportedAxes";
import { getComparePairs } from "@/lib/seo";
import { compareFacts } from "@/lib/compareFacts";
import { buildItemListJsonLd, racketName } from "@/lib/jsonld";
import { absUrl, pageMetadata } from "@/lib/site";
import {
  AXIS_LABEL,
  formatDateUk,
  formatPriceGbp,
  SPEC_LABELS,
  formatTouch,
} from "@/lib/format";
import { PairStage } from "@/components/PairStage";
import { PublishedValue, ScaleValue } from "@/components/ComparisonCells";
import styles from "@/components/Comparison.module.css";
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
  const cards = [a, b];
  const facts = compareFacts(a, b);
  const scores = cards.map(feel);
  const specs = ["shape", "balance", "weightMin", "weightMax", "face", "carbonK", "core", "surface", "level"] as const;

  return (
    <div className={styles.page}>
      <PairStage pair={[a, b]} checked={formatDateUk(getCatalogue().generatedAt)} crumbs={[
        { name: "Home", path: "/" },
        { name: "Guides", path: "/best" },
        { name: title(a, b), path: `/compare/${p.slug}` },
      ]} />
      <div className={styles.wrap}>
        <div className="my-5 flex flex-wrap items-center justify-between gap-3">
          {/* Reserve the summary height even when the heading arrives first. */}
          <h2 className={`${styles.heading} flex min-h-10 items-center`}>Estimated feel</h2>
          {facts.length > 0 && (
            <details className="rb-details max-w-3xl text-sm text-[var(--ink-muted)] open:basis-full">
              <summary className="min-h-10 cursor-pointer font-semibold">What differs</summary>
              <ul className="list-disc space-y-2 pl-5">
                {facts.map((f) => <li key={f}>{f}</li>)}
              </ul>
            </details>
          )}
        </div>

        <table className={styles.table}>
          <caption className="sr-only">{title(a, b)} specification comparison</caption>
          <thead>
            <tr>
              <th scope="col">Spec</th>
              {cards.map((r) => (
                <th key={r.id} scope="col">
                  {a.brand === b.brand ? r.model : r.brand}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AXES.map((axis) => {
              const values = cards.map((r, i) => supportsAxis(axis, r.specs) ? scores[i][axis] : null);
              return (
                <tr key={axis} data-different={!values.includes(null) && values[0] !== values[1]}>
                  <th scope="row" title={AXIS_LABEL[axis]}>{axis === "manoeuvrability" ? "Handling" : AXIS_LABEL[axis]}</th>
                  {cards.map((r, i) => <td key={r.id}><ScaleValue score={values[i]} /></td>)}
                </tr>
              );
            })}
            <tr data-different={scores.every((f) => f.touch) && scores[0].touch !== scores[1].touch}>
              <th scope="row">Touch</th>
              {cards.map((r, i) => <td key={r.id}>{formatTouch(scores[i].touch)}</td>)}
            </tr>
          </tbody>
          <tbody>
            <tr>
              <th colSpan={3} scope="rowgroup"><h2 className={styles.heading}>Published specs</h2></th>
            </tr>
            {specs.map((key) => {
              const values = cards.map((r) => r.specs[key].value);
              return (
                <tr key={key} data-different={!values.includes(null) && values[0] !== values[1]}>
                  <th scope="row">{SPEC_LABELS[key]}</th>
                  {cards.map((r) => <td key={r.id}><PublishedValue spec={key} specs={r.specs} /></td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className={styles.note}>
          ≠ marks a difference. Open a spec for its sources. A dash means there’s no published evidence.
          Feel scores use our <Link href="/how-we-rank" className="rb-link">open rules</Link>.
        </p>
        <div className={styles.actions}>
          <Link href={`/compare?ids=${encodeURIComponent(`${a.id},${b.id}`)}`}>
            <Scale size={17} aria-hidden /> Open interactive compare
          </Link>
          <Link href="/best">All UK guides</Link>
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
