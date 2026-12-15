import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRightLeft, ChevronDown, Scale } from "lucide-react";
import type { Racket } from "@engine/types";
import { upgradeCheck, type UpgradeRow } from "@engine/upgrade";
import { getCatalogue, getRacketById } from "@/lib/catalogue";
import { ScaleValue } from "@/components/ComparisonCells";
import { getUpgradePairs } from "@/lib/seo";
import { parseUpgradeSlug } from "@/lib/upgradePairs";
import { PairStage } from "@/components/PairStage";
import { pageMetadata } from "@/lib/site";
import { formatDateUk, formatWeight, weightLabel } from "@/lib/format";
import styles from "@/components/Comparison.module.css";

// Only the curated pairs are built at deploy time. Any other pair of real rackets renders on demand and is noindex.
export const dynamicParams = true;

export async function generateStaticParams() {
  return getUpgradePairs().map((p) => ({ pair: p.slug }));
}

function resolve(slug: string): { y: Racket; x: Racket } | null {
  const ids = parseUpgradeSlug(slug);
  if (!ids || ids[0] === ids[1]) return null;
  const y = getRacketById(ids[0]), x = getRacketById(ids[1]);
  return y && x ? { y, x } : null;
}

const short = (r: Racket) => `${r.brand} ${r.model}${r.year ? ` ${r.year}` : ""}`;
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);

// A minimum or maximum alone is useful to show, but comparing midpoints
// requires both ends. Keep incomplete ranges out of the verdict and arm note.
function upgradeVerdict(y: Racket, x: Racket) {
  const limits = [y, x].map(({ specs: s }) => {
    const min = s.weightMin.value, max = s.weightMax.value;
    if ((min == null) === (max == null)) return null;
    return `${weightLabel(min, max)} ${formatWeight(min, max)}`;
  });
  const complete = (r: Racket, i: number): Racket => limits[i] ? {
    ...r,
    specs: {
      ...r.specs,
      weightMin: { ...r.specs.weightMin, value: null },
      weightMax: { ...r.specs.weightMax, value: null },
    },
  } : r;
  const verdict = upgradeCheck(complete(y, 0), complete(x, 1));
  if (limits.some(Boolean)) {
    const row = verdict.rows.find((r) => r.key === "weight")!;
    row.y = limits[0] ?? row.y;
    row.x = limits[1] ?? row.x;
    row.text = "We need both ends of each weight range to compare the midpoints.";
  }
  return verdict;
}

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair } = await params;
  const r = resolve(pair);
  if (!r) return { title: "Upgrade check not found", robots: { index: false, follow: false } };
  const v = upgradeVerdict(r.y, r.x);
  const indexed = getUpgradePairs().some((p) => p.slug === pair);
  return pageMetadata({
    title: `${short(r.y)} to ${short(r.x)}: Worth the Upgrade?`,
    description: clip(`${v.headline}${v.limitedNote ? " Verdict limited by unknown specs." : ""} UK prices checked ${formatDateUk(getCatalogue().generatedAt)}.`, 200),
    path: `/upgrade/${pair}`,
    noindex: !indexed,
  });
}

const DIR_WORD: Record<UpgradeRow["direction"], string> = { up: "Higher", down: "Lower", same: "Same", unknown: "" };
function changeLabel(r: UpgradeRow): string {
  if (!r.known) return "Unknown";
  if (r.key === "shape") return r.direction === "same" ? "Same" : "Different";
  if (r.direction === "same") return r.y === r.x ? "Same" : "About the same";
  const dirWord = { balance: ["More head-heavy", "More head-light"], weight: ["Heavier", "Lighter"], stiffness: ["Firmer", "Softer"], sweetSpot: ["Larger", "Smaller"], price: ["Dearer", "Cheaper"] } as Record<string, [string, string]>;
  const w = dirWord[r.key]?.[r.direction === "up" ? 0 : 1] ?? `${DIR_WORD[r.direction]}`;
  return `${r.size === 1 ? "Slightly " : ""}${r.size === 1 ? w.toLowerCase() : w}`;
}

export default async function UpgradePairPage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const r = resolve(pair);
  if (!r) notFound();
  const { y, x } = r;
  const v = upgradeVerdict(y, x);
  const checked = formatDateUk(getCatalogue().generatedAt);
  const title = `${short(y)} to ${short(x)}`;

  return (
    <div className={styles.page}>
      <PairStage pair={[y, x]} checked={checked} upgrade crumbs={[
        { name: "Home", path: "/" },
        { name: "Upgrade check", path: "/upgrade" },
        { name: title, path: `/upgrade/${pair}` },
      ]} />
      <div className={styles.wrap}>
        <section aria-labelledby="verdict-heading" className={styles.verdict} data-testid="verdict">
          <h2 id="verdict-heading" className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">The verdict</h2>
          <p className={styles.heading} data-testid="verdict-headline">{v.headline}</p>
          {v.limitedNote && (
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]" data-testid="limited-note">{v.limitedNote}</p>
          )}
          {!v.same && !v.limitedNote && (
            <p className="text-sm text-[var(--ink-muted)]" data-testid="full-note">All six core specs published.</p>
          )}
          {(v.armNote || v.details.length > 0) && (
            <details className="rb-details space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
              <summary className="min-h-10 cursor-pointer font-semibold text-[var(--ink)]">
                {v.armNote ? "Arm check and details" : "Verdict details"}
              </summary>
              {v.armNote && <p data-testid="arm-note"><strong>Arm check.</strong> {v.armNote}</p>}
              {v.details.map((detail) => <p key={detail}>{detail}</p>)}
            </details>
          )}
        </section>
        <section aria-labelledby="diff-heading">
          <h2 id="diff-heading" className="mb-3 font-display text-2xl font-extrabold">What changes</h2>
          <table className={`${styles.table} ${styles.upgrade}`} data-testid="diff-table">
            <caption className="sr-only">{title} specification comparison</caption>
            <thead>
              <tr>
                <th scope="col">Spec</th>
                <th scope="col">You have</th>
                <th scope="col">Thinking of</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              {v.rows.map((row) => (
                <tr key={row.key} data-testid={`row-${row.key}`} data-different={row.known && row.direction !== "same"}>
                  <th scope="row">{row.label}</th>
                  {[row.y, row.x].map((value, i) => (
                    <td key={i} className={value.startsWith("Unknown") ? "text-[var(--ink-muted)]" : ""}>
                      {value.endsWith("/5") ? <ScaleValue score={Number(value.slice(0, -2))} /> : value}
                    </td>
                  ))}
                  <td>
                    <details className={styles.source}>
                      <summary>{changeLabel(row)}<ChevronDown size={14} aria-hidden /></summary>
                      <div>{row.text}</div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.note}>
            Open a change for the reason. <Link href="/how-we-rank" className="rb-link">Our rules</Link> estimate power, control,
            comfort and stiffness from published specs. Shape gives the likely sweet spot. Nothing here is medical advice.
          </p>
        </section>
        <div className={styles.actions}>
          <Link href={`/compare?ids=${encodeURIComponent(`${y.id},${x.id}`)}`}>
            <Scale size={17} aria-hidden /> Full side-by-side with sources
          </Link>
          <Link href={`/upgrade/${x.id}-vs-${y.id}`}>
            <ArrowRightLeft size={17} aria-hidden /> Swap them round
          </Link>
          <Link href={`/upgrade?y=${encodeURIComponent(y.id)}`}>Try another racket</Link>
        </div>
      </div>
    </div>
  );
}
