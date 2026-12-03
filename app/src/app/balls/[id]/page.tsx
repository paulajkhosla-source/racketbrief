import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ExternalLink, FlaskConical } from "lucide-react";
import type { Sourced } from "@engine/types";
import type { Ball, BallScore } from "@engine/balls";
import { bestPerBall, bestPerCan, ballName, isTemplateShopSpeed, longevityScore, speedScore, TIER_LABEL } from "@engine/balls";
import { absUrl, pageMetadata } from "@/lib/site";
import { RetailerLink, PriceDisclosure } from "@/components/RetailerLink";
import { hasAffiliateLink, sortPricesForDisplay } from "@/lib/affiliate";
import { getBalls, getBallById, getBallPhotos } from "@/lib/balls";
import { formatPerBall, packLabel, SCORE_CONFIDENCE_LABEL } from "@/lib/ballView";
import { buildBallProductJsonLd } from "@/lib/jsonld";
import { CONFIDENCE_LABEL, formatDateUk, formatPriceGbp, formatRawPrice } from "@/lib/format";
import { formatImageCredit } from "@/lib/photo";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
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

function ScoreCard({ title, score, testId }: { title: string; score: BallScore; testId: string }) {
  return (
    <div className="rounded-2xl rb-card p-4 space-y-1.5" data-testid={testId}>
      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-faint)]">{title}</div>
      <div className="font-display text-2xl font-extrabold text-[var(--ink)]">{score.label}</div>
      <div className="text-xs font-semibold text-[var(--accent)]">{score.confidence ? SCORE_CONFIDENCE_LABEL[score.confidence] : "No usable data"}</div>
      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
        {score.basis}
        {score.url && (
          <>
            {" "}
            <a href={score.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-[var(--accent)] hover:underline">
              Source <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
            </a>
          </>
        )}
      </p>
      {score.note && <p className="rounded-lg bg-[var(--amber-soft)] px-2 py-1 text-xs text-[var(--amber)]">{score.note}</p>}
    </div>
  );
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
    <div className="court-mesh min-h-[calc(100dvh-4rem)] overflow-x-clip">
      <JsonLd data={buildBallProductJsonLd(b, absUrl, photo?.src800 ?? null)} />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs crumbs={crumbs} />
          <span className="font-mono-num text-xs text-[var(--ink-faint)]">Snapshot {formatDateUk(generatedAt)}</span>
        </div>

        <header className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <figure className="shrink-0">
            <BallPhoto src={photo?.src800 ?? null} alt={`${name} padel balls`} cutout={photo?.cutout} className="h-48 w-48" />
            {photo && (
              <figcaption className="mt-1.5 max-w-48 text-[10px] text-[var(--ink-faint)]">
                {photo.page ? <a href={photo.page} target="_blank" rel="noopener noreferrer" className="hover:underline">{formatImageCredit(photo.credit)}</a> : formatImageCredit(photo.credit)}
                {" · "}<Link href="/image-credits#balls" className="hover:underline">Credits</Link>
              </figcaption>
            )}
          </figure>
          <div className="min-w-0 flex-1 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-faint)]">{b.brand}{b.year ? ` · ${b.year}` : ""}</p>
            <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">{name} padel balls</h1>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono-num text-2xl font-extrabold text-[var(--ink)]" data-testid="detail-per-ball">{formatPerBall(pb?.perBallGbp ?? null)}</span>
              {pb && <span className="text-sm text-[var(--ink-muted)]">per ball, lowest UK in-stock ({pb.retailer}, {packLabel(pb)}, {formatPriceGbp(pb.priceGbp)}{pb.shipsFrom !== "UK" ? `, ships from ${pb.shipsFrom}` : ""})</span>}
            </div>
            {pc && <p className="text-sm text-[var(--ink-muted)]">Per can from <strong className="text-[var(--ink)]">£{pc.perCanGbp!.toFixed(2)}</strong> ({pc.retailer}, {packLabel(pc)}).</p>}
            <div className="flex flex-wrap gap-2">
              <Link href={`/balls/compare?ids=${encodeURIComponent(b.id)}`} className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-semibold text-[var(--ink)]">Compare with…</Link>
              <Link href="/balls" className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> All balls</Link>
            </div>
          </div>
        </header>

        <section aria-labelledby="scores" className="grid gap-4 sm:grid-cols-2">
          <h2 id="scores" className="sr-only">Speed and longevity</h2>
          <ScoreCard title="Speed" score={sp} testId="speed-score" />
          <ScoreCard title="Longevity" score={lg} testId="longevity-score" />
        </section>

        <section aria-labelledby="specs-h" className="space-y-3">
          <h2 id="specs-h" className="font-display text-xl font-bold text-[var(--ink)]">Specs, with sources</h2>
          <div className="overflow-x-auto rounded-2xl rb-card">
            <table className="w-full text-left text-sm" data-testid="ball-specs">
              <tbody>
                {ROWS.map(([k, label]) => {
                  const s = b.specs[k] as Sourced<unknown>;
                  return (
                    <tr key={k} className="border-b border-[var(--border)] last:border-0 align-top">
                      <th scope="row" className="w-44 px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)]">{label}</th>
                      <td className={`px-4 py-2.5 ${s.value == null ? "text-[var(--ink-faint)]" : "font-medium text-[var(--ink)]"}`}>
                        {show(k, s.value)}
                        {s.raw && s.value != null && <div className="mt-0.5 text-[11px] italic text-[var(--ink-faint)]">&ldquo;{s.raw.slice(0, 140)}&rdquo;</div>}
                        {k === "speedCategory" && isTemplateShopSpeed(s) && (
                          <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">Shop label, low confidence — not used for the speed score.</div>
                        )}
                        {s.conflict?.length ? <div className="mt-0.5 text-[11px] text-[var(--amber)]">Other sources say: {s.conflict.map((c) => `${show(k, c.value)} (${c.source})`).join("; ")}</div> : null}
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-[var(--ink-muted)]">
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
            <h2 id="lab-h" className="flex items-center gap-2 font-display text-xl font-bold text-[var(--ink)]"><FlaskConical className="h-5 w-5" aria-hidden="true" /> Independent lab test</h2>
            {b.lab.map((l) => (
              <div key={l.testId} className="rounded-2xl rb-card p-4 space-y-2 text-sm text-[var(--ink-muted)]" data-testid="lab-result">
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
              </div>
            ))}
          </section>
        )}

        <section aria-labelledby="claims-h" className="space-y-3">
          <h2 id="claims-h" className="font-display text-xl font-bold text-[var(--ink)]">What the brand and shops claim about durability</h2>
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
        </section>

        <section aria-labelledby="prices-h" className="space-y-3">
          <h2 id="prices-h" className="font-display text-xl font-bold text-[var(--ink)]">UK prices</h2>
          <div className="overflow-x-auto rounded-2xl rb-card">
            <PriceDisclosure prices={b.prices} className="px-4 py-2 text-[11px] text-[var(--ink-muted)]" />
            <table className="w-full text-left text-sm" data-testid="ball-prices">
              <thead className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                <tr><th className="px-4 py-2">Shop</th><th className="px-4 py-2">Pack</th><th className="px-4 py-2">Price</th><th className="px-4 py-2">Per can</th><th className="px-4 py-2">Per ball</th><th className="px-4 py-2">Stock</th></tr>
              </thead>
              <tbody>
                {sortPricesForDisplay(b.prices).map((p, i) => (
                  <tr key={`${p.url}-${i}`} className="border-t border-[var(--border)]">
                    <td className="px-4 py-2"><RetailerLink url={p.url} retailerId={p.retailerId} className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline">{p.retailer}<ExternalLink className="h-2.5 w-2.5" aria-hidden="true" /></RetailerLink>
                      <div className="text-[10px] text-[var(--ink-faint)]">Checked {formatDateUk(p.checked)}{p.priceGbp == null ? " · not a UK price" : p.shipsFrom !== "UK" ? ` · ships from ${p.shipsFrom}` : ""}</div></td>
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
