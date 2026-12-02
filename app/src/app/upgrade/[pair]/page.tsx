import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRightLeft, Scale } from "lucide-react";
import type { Racket } from "@engine/types";
import { upgradeCheck, type UpgradeRow } from "@engine/upgrade";
import { getCatalogue, getRacketById } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { getUpgradePairs } from "@/lib/seo";
import { parseUpgradeSlug } from "@/lib/upgradePairs";
import { racketName } from "@/lib/jsonld";
import { absUrl, pageMetadata } from "@/lib/site";
import { formatDateUk } from "@/lib/format";
import { RacketPhoto } from "@/components/RacketPhoto";
import { Breadcrumbs } from "@/components/Breadcrumbs";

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

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair } = await params;
  const r = resolve(pair);
  if (!r) return { title: "Upgrade check not found", robots: { index: false, follow: false } };
  const v = upgradeCheck(r.y, r.x);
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
  if (r.direction === "same") return "Same";
  const dirWord = { balance: ["More head-heavy", "More head-light"], weight: ["Heavier", "Lighter"], stiffness: ["Firmer", "Softer"], sweetSpot: ["Larger", "Smaller"], price: ["Dearer", "Cheaper"] } as Record<string, [string, string]>;
  const w = dirWord[r.key]?.[r.direction === "up" ? 0 : 1] ?? `${DIR_WORD[r.direction]}`;
  return `${r.size === 1 ? "Slightly " : ""}${r.size === 1 ? w.toLowerCase() : w}`;
}

export default async function UpgradePairPage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const r = resolve(pair);
  if (!r) notFound();
  const { y, x } = r;
  const v = upgradeCheck(y, x);
  const manifest = getImageManifest();
  const checked = formatDateUk(getCatalogue().generatedAt);
  const title = `${short(y)} to ${short(x)}`;

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)] overflow-x-clip">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs
          crumbs={[
            { name: "Home", path: "/" },
            { name: "Upgrade check", path: "/upgrade" },
            { name: title, path: `/upgrade/${pair}` },
          ]}
        />
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Upgrade check · prices checked {checked}</p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
            Have the {short(y)}? Thinking of the {short(x)}?
          </h1>
        </header>

        <section className="grid grid-cols-2 gap-4" aria-label="The two rackets">
          {[{ r: y, tag: "You have" }, { r: x, tag: "You're thinking of" }].map(({ r: k, tag }) => (
            <Link key={k.id} href={`/rackets/${k.id}`} className="flex flex-col items-center gap-2 rounded-2xl rb-card p-4 text-center hover:-translate-y-0.5">
              <RacketPhoto brand={k.brand} model={k.model} year={k.year} photo={manifest.byId.get(k.id) ?? null} variant="card" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">{tag}</span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faint)]">{k.brand} · {k.year ?? "year unknown"}</span>
              <span className="font-display text-lg font-extrabold text-[var(--ink)]">{k.model}</span>
              <span className="text-xs font-semibold text-[var(--accent)]">Full specs and prices</span>
            </Link>
          ))}
        </section>

        <section aria-labelledby="verdict-heading" className="space-y-3 rounded-2xl rb-card p-5 sm:p-6" data-testid="verdict">
          <h2 id="verdict-heading" className="font-display text-lg font-bold text-[var(--ink)]">The verdict</h2>
          <p className="text-lg font-semibold leading-snug text-[var(--ink)]" data-testid="verdict-headline">{v.headline}</p>
          {v.details.map((d) => (
            <p key={d} className="text-sm leading-relaxed text-[var(--ink-muted)]">{d}</p>
          ))}
          {v.armNote && (
            <p className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3 text-sm leading-relaxed text-[var(--ink)]" data-testid="arm-note">
              <strong>Arm check:</strong> {v.armNote}
            </p>
          )}
          {v.limitedNote && (
            <p className="rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-sm leading-relaxed text-[var(--ink-muted)]" data-testid="limited-note">
              {v.limitedNote}
            </p>
          )}
          {!v.same && !v.limitedNote && (
            <p className="text-xs text-[var(--ink-faint)]" data-testid="full-note">All six core specs are published for both rackets, so this is a full verdict.</p>
          )}
        </section>

        <section aria-labelledby="diff-heading" className="space-y-3">
          <h2 id="diff-heading" className="font-display text-lg font-bold text-[var(--ink)]">What changes, spec by spec</h2>
          <div className="overflow-x-auto rounded-2xl rb-card">
            <table className="w-full min-w-[560px] text-sm" data-testid="diff-table">
              <caption className="sr-only">{title}: what changes</caption>
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                  <th scope="col" className="px-4 py-3 font-semibold">Spec</th>
                  <th scope="col" className="px-4 py-3 font-semibold">You have</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Thinking of</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Change</th>
                </tr>
              </thead>
              <tbody>
                {v.rows.map((row) => (
                  <tr key={row.key} className="border-b border-[var(--border)] align-top last:border-0" data-testid={`row-${row.key}`}>
                    <th scope="row" className="px-4 py-2.5 text-left font-medium text-[var(--ink-muted)]">{row.label}</th>
                    <td className={`px-4 py-2.5 ${row.y.startsWith("Unknown") ? "text-[var(--ink-faint)]" : "text-[var(--ink)]"}`}>{row.y}</td>
                    <td className={`px-4 py-2.5 ${row.x.startsWith("Unknown") ? "text-[var(--ink-faint)]" : "text-[var(--ink)]"}`}>{row.x}</td>
                    <td className="px-4 py-2.5 text-[var(--ink)]">
                      <span className="font-semibold">{changeLabel(row)}</span>
                      <span className="block text-xs text-[var(--ink-muted)]">{row.text}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-faint)]">
            Power, control, comfort and stiffness are estimates from published materials and geometry by{" "}
            <Link href="/how-we-rank" className="font-semibold text-[var(--accent)] hover:underline">our open rules</Link>
            , not measurements. Sweet spot is read from shape alone. Each estimate is only made when the specs it needs are published for both rackets. Nothing here is medical advice.
          </p>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href={`/upgrade/${x.id}-vs-${y.id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)]">
            <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
            Swap them round
          </Link>
          <Link href={`/upgrade?y=${encodeURIComponent(y.id)}`} className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--ink)]">
            Try another racket
          </Link>
          <Link
            href={`/compare?ids=${encodeURIComponent(`${y.id},${x.id}`)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--volt)] px-5 py-2.5 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
          >
            <Scale className="h-4 w-4" aria-hidden="true" />
            Full side-by-side with sources
          </Link>
        </div>
      </div>
    </div>
  );
}
