import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ExternalLink, FlaskConical } from "lucide-react";
import type { Sourced } from "@engine/types";
import type { Ball } from "@engine/balls";
import { bestPerBall, bestPerCan, ballName, isTemplateShopSpeed, longevityScore, speedScore, TIER_LABEL } from "@engine/balls";
import { absUrl, pageMetadata } from "@/lib/site";
import { RetailerLink, PriceDisclosure } from "@/components/RetailerLink";
import { hasAffiliateLink, sortPricesForDisplay } from "@/lib/affiliate";
import { getBalls, getBallById, getBallPhotos } from "@/lib/balls";
import { formatPerBall, packLabel } from "@/lib/ballView";
import { buildBallProductJsonLd } from "@/lib/jsonld";
import { CONFIDENCE_LABEL, formatDateUk, formatPriceGbp, formatRawPrice } from "@/lib/format";
import { formatImageCredit } from "@/lib/photo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ScoreChip } from "@/components/balls/ScoreChip";
import styles from "@/components/balls/balls.module.css";
import { BallPhoto } from "@/components/balls/BallPhoto";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getBalls().balls.map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const b = getBallById(id);
  if (!b) return { title: "Ball not found" };
  const pb = bestPerBall(b);
  return pageMetadata({
    title: `${ballName(b)} Padel Balls: Speed, Durability, UK Price`,
    description: `${ballName(b)} padel balls: stated speed and durability evidence with sources, approvals, and UK prices per can and per ball${pb ? ` (from £${pb.perBallGbp!.toFixed(2)} a ball)` : ""}.`,
    path: `/balls/${b.id}`,
  });
}

type SpecKey = keyof Ball["specs"];
const ROWS: [SpecKey, string][] = [
  ["type", "Type"], ["speedCategory", "Speed (stated)"], ["speedRating", "Brand speed rating"], ["controlRating", "Brand control rating"],
  ["durabilityRating", "Brand durability rating"], ["pressure", "Internal pressure"], ["rebound", "Rebound"], ["felt", "Felt"],
  ["composition", "Felt composition"], ["core", "Core"], ["approvals", "Approvals"], ["ballsPerCan", "Balls per can"],
  ["altitude", "Altitude version"], ["conditions", "Conditions (stated)"],
];

function show(k: SpecKey, v: unknown): string {
  if (v == null) return "Not published";
  if (Array.isArray(v)) return v.join(", ");
  if (k === "speedCategory") return TIER_LABEL[v as keyof typeof TIER_LABEL];
  if (k === "type") return v === "pressurised" ? "Pressurised" : "Pressureless";
  if (k === "speedRating" || k === "durabilityRating" || k === "controlRating") return `${v}/10`;
  if (k === "altitude") return v === "high and low" ? "High and low altitude" : `${String(v)[0].toUpperCase()}${String(v).slice(1)} altitude`;
  return String(v);
}

export default async function BallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { balls, generatedAt } = getBalls();
  const b = balls.find((x) => x.id === id);
  if (!b) notFound();
  const photo = getBallPhotos().get(b.id) ?? null;
  const sp = speedScore(b);
  const lg = longevityScore(b);
  const pb = bestPerBall(b);
  const pc = bestPerCan(b);
  const name = ballName(b);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Padel balls", path: "/balls" },
    { name, path: `/balls/${b.id}` },
  ];

  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <JsonLd data={buildBallProductJsonLd(b, absUrl, photo?.src800 ?? null)} />
      <div className={`${styles.wrap} space-y-6`}>
        <div className={styles.trail}>
          <Breadcrumbs crumbs={crumbs} />
          <span className="text-xs text-[var(--ink-muted)]">Snapshot {formatDateUk(generatedAt)}</span>
        </div>

        <div className={styles.detail}>
          <figure>
            <div className={styles.feature}>
              <BallPhoto src={photo?.src400 ?? null} largeSrc={photo?.src800} alt={`${name} padel balls`} cutout={photo?.cutout} priority />
            </div>
            {photo && (
              <figcaption className="mt-2 text-xs text-[var(--ink-muted)]">
                {photo.page ? <a href={photo.page} target="_blank" rel="noopener noreferrer" className="underline">{formatImageCredit(photo.credit)}</a> : formatImageCredit(photo.credit)}
                {" · "}<Link href="/image-credits#balls" className="underline">Credits</Link>
              </figcaption>
            )}
          </figure>
          <div className="min-w-0 space-y-4">
            <h1>{name} <span className="sr-only">padel balls</span></h1>
            {b.year && <p className="text-sm text-[var(--ink-muted)]">{b.year} model</p>}
            <PriceDisclosure prices={b.prices} />
            <div className="space-y-1 text-sm text-[var(--ink-muted)]">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-display text-3xl font-extrabold text-[var(--ink)]" data-testid="detail-per-ball">{formatPerBall(pb?.perBallGbp ?? null)}</span>
                {pb && <span>per ball · lowest UK price in stock</span>}
              </div>
              {pb && <p>{pb.retailer} · {packLabel(pb)} · {formatPriceGbp(pb.priceGbp)}{pb.shipsFrom !== "UK" && ` · ships from ${pb.shipsFrom}`}</p>}
              {pc && <p>Per can from <strong className="text-[var(--ink)]">£{pc.perCanGbp!.toFixed(2)}</strong> · {pc.retailer} · {packLabel(pc)}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
              <a href="#prices-h" className="rounded-full bg-[var(--volt)] px-5 py-3 text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]">UK prices</a>
              <Link href={`/balls/compare?ids=${encodeURIComponent(b.id)}`} className="rb-link py-3">Compare</Link>
              <Link href="/balls" className="inline-flex items-center gap-1 py-3 hover:underline"><ArrowLeft size={16} aria-hidden="true" /> All balls</Link>
            </div>
            <section aria-labelledby="scores" className={styles.scores}>
              <h2 id="scores" className="sr-only">Speed and longevity</h2>
              <ScoreChip name="Speed" score={sp} testId="speed-score" />
              <ScoreChip name="Longevity" score={lg} testId="longevity-score" />
            </section>
          </div>
        </div>

        <section aria-labelledby="specs-h" className="space-y-3">
          <h2 id="specs-h" className="scroll-mt-20 font-display text-3xl font-extrabold">Specs, with sources</h2>
          <div className="overflow-x-auto rounded-2xl rb-card">
            <table className={styles.specs} aria-labelledby="specs-h" data-testid="ball-specs">
              <tbody>
                {ROWS.map(([k, label]) => {
                  const s = b.specs[k] as Sourced<unknown>;
                  return (
                    <tr key={k} className="border-b border-[var(--border)] last:border-0 align-top">
                      <th scope="row" className="w-44 px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)]">{label}</th>
                      <td className={`px-4 py-2.5 ${s.value == null ? "text-[var(--ink-faint)]" : "font-medium text-[var(--ink)]"}`}>
                        {show(k, s.value)}
                        {s.raw && s.value != null && <details className="rb-details text-xs text-[var(--ink-muted)]"><summary className="cursor-pointer py-1">Wording</summary>&ldquo;{s.raw.slice(0, 140)}&rdquo;</details>}
                        {k === "speedCategory" && isTemplateShopSpeed(s) && (
                          <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">Shop label, low confidence — not used for the speed score.</div>
                        )}
                        {s.conflict?.length ? <div className="mt-0.5 text-[11px] text-[var(--amber)]">Other sources say: {s.conflict.map((c) => `${show(k, c.value)} (${c.source})`).join("; ")}</div> : null}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--ink-muted)]">
                        {s.url ? (
                          <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            {s.source} · {s.confidence ? CONFIDENCE_LABEL[s.confidence] : ""} · {formatDateUk(s.checked)}
                          </a>
                        ) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {b.lab.length > 0 && (
          <section aria-labelledby="lab-h" className="space-y-3">
            <h2 id="lab-h" className="flex items-center gap-2 font-display text-2xl font-extrabold"><FlaskConical className="h-5 w-5" aria-hidden="true" /> Independent lab test</h2>
            {b.lab.map((l) => (
              <details key={l.testId} className="rb-details rb-details-block space-y-3 text-sm text-[var(--ink-muted)]" data-testid="lab-result">
                <summary className="cursor-pointer py-3 font-semibold">{l.publisher} · {formatDateUk(l.published)}</summary>
                <p>
                  <strong className="text-[var(--ink)]">{l.publisher}</strong>, tested by {l.lab}, published {formatDateUk(l.published)} (tested as &ldquo;{l.testedAs}&rdquo;).{" "}
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--accent)] hover:underline">Read the test</a>
                  {l.tableUrl && <> · <a href={l.tableUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--accent)] hover:underline">Results table (PDF)</a></>}
                </p>
                <ul className="grid gap-1 sm:grid-cols-3 font-mono-num text-xs">
                  <li>Overall durability grade: <strong className="text-[var(--ink)]">{l.overall}/10</strong></li>
                  <li>Wear (weight + compression): <strong className="text-[var(--ink)]">{l.endurance}/10</strong></li>
                  <li>Court pace rate (new): <strong className="text-[var(--ink)]">{l.courtPaceRate}</strong> ({l.courtSpeedNew})</li>
                  <li>Bounce from 254 cm: <strong className="text-[var(--ink)]">{l.bounceCm} cm</strong></li>
                  <li>Softer after 666 hits: <strong className="text-[var(--ink)]">{l.softerPct}%</strong></li>
                  <li>Court speed after 666 hits: <strong className="text-[var(--ink)]">{l.slowerAfterPct}%</strong></li>
                </ul>
                <p className="text-xs" data-testid="lab-caveat">
                  Test published {formatDateUk(l.published)}. Newer versions of the same ball may differ; the result applies to the version tested.
                </p>
                {l.caveat && !/newer versions may differ/i.test(l.caveat) && <p className="text-xs">{l.caveat}</p>}
              </details>
            ))}
          </section>
        )}

        <details className="rb-details rb-details-block space-y-3 border-y border-[var(--border)]">
          <summary className="cursor-pointer py-4 font-semibold">Durability claims</summary>
          {b.durabilityClaims.length ? (
            <ul className="space-y-2 text-sm" data-testid="durability-claims">
              {b.durabilityClaims.slice(0, 6).map((c) => (
                <li key={c.text} className="rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2 text-[var(--ink-muted)]">
                  &ldquo;{c.text}&rdquo;{" "}
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-[var(--accent)] hover:underline">
                    {c.source} · {CONFIDENCE_LABEL[c.confidence]}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">None found.</p>
          )}
          <p className="text-xs text-[var(--ink-faint)]">Claims are quoted, not scored. Only lab tests and brand ratings feed the longevity score.</p>
        </details>

        <section aria-labelledby="prices-h" className="space-y-3">
          <h2 id="prices-h" className="scroll-mt-20 font-display text-3xl font-extrabold">UK prices</h2>
          <div className="overflow-x-auto rounded-2xl rb-card">
            <table className={styles.prices} aria-labelledby="prices-h" data-testid="ball-prices">
              <thead className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                <tr><th className="px-4 py-2">Shop</th><th className="px-4 py-2">Pack</th><th className="px-4 py-2">Price</th><th className="px-4 py-2">Per can</th><th className="px-4 py-2">Per ball</th><th className="px-4 py-2">Stock</th></tr>
              </thead>
              <tbody>
                {sortPricesForDisplay(b.prices).map((p, i) => (
                  <tr key={`${p.url}-${i}`} className="border-t border-[var(--border)]">
                    <td className="px-4 py-2"><RetailerLink offer={p} className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline">{p.retailer}<ExternalLink className="h-2.5 w-2.5" aria-hidden="true" /></RetailerLink>
                      <div className="text-xs text-[var(--ink-muted)]">Checked {formatDateUk(p.checked)}{p.priceGbp == null ? " · not a UK price" : p.shipsFrom !== "UK" ? ` · ships from ${p.shipsFrom}` : ""}</div></td>
                    <td className="px-4 py-2 text-xs text-[var(--ink-muted)]">{p.packNote ? `Pack unclear (${p.packNote})` : packLabel(p)}</td>
                    <td className="px-4 py-2 font-mono-num">{formatRawPrice(p.priceRaw, p.currency)}</td>
                    <td className="px-4 py-2 font-mono-num">{p.perCanGbp != null ? `£${p.perCanGbp.toFixed(2)}` : "—"}</td>
                    <td className="px-4 py-2 font-mono-num">{p.perBallGbp != null ? `£${p.perBallGbp.toFixed(2)}` : "—"}</td>
                    <td className="px-4 py-2 text-xs">{p.inStock ? <span className="text-[var(--emerald)]">In stock</span> : <span className="text-[var(--ink-faint)]">Out of stock</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--ink-faint)]">
            {hasAffiliateLink(b.prices)
              ? "Prices are a dated snapshot; check the shop before buying."
              : "Plain shop links, no affiliate tags. Prices are a dated snapshot; check the shop before buying."}
          </p>
        </section>
      </div>
    </div>
  );
}
