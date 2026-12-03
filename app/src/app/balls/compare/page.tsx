import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import type { Ball } from "@engine/balls";
import { bestPerBall, bestPerCan, ballName, longevityScore, speedScore, TIER_LABEL } from "@engine/balls";
import { pageMetadata } from "@/lib/site";
import { getBalls, getBallPhotos } from "@/lib/balls";
import { formatPerBall, packLabel, SCORE_CONFIDENCE_LABEL } from "@/lib/ballView";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RetailerLink } from "@/components/RetailerLink";
import { preferredBuyOffer } from "@/lib/affiliate";
import { BallPhoto } from "@/components/balls/BallPhoto";

export const metadata: Metadata = pageMetadata({
  title: "Compare Padel Balls Side by Side",
  description: "Compare up to 4 padel balls side by side: speed and longevity with their basis, approvals, felt, core and lowest UK price per ball.",
  path: "/balls/compare",
});

const MAX = 4;

function idsFrom(sp: Record<string, string | string[] | undefined>): string[] {
  const raw = ([] as string[]).concat(sp.ids ?? []).join(",");
  return [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, MAX);
}

type Row = { label: string; get: (b: Ball) => React.ReactNode };
const notPub = <span className="text-[var(--ink-faint)]">Not published</span>;
const ROWS: Row[] = [
  { label: "Speed", get: (b) => { const s = speedScore(b); return <span title={s.basis}>{s.label}{s.confidence && <span className="block text-[11px] text-[var(--ink-muted)]">{SCORE_CONFIDENCE_LABEL[s.confidence]}</span>}</span>; } },
  { label: "Longevity", get: (b) => { const s = longevityScore(b); return <span title={s.basis}>{s.label}{s.confidence && <span className="block text-[11px] text-[var(--ink-muted)]">{SCORE_CONFIDENCE_LABEL[s.confidence]}</span>}</span>; } },
  { label: "Price per ball (UK, in stock)", get: (b) => {
      const p = bestPerBall(b);
      if (!p) return "Price unavailable";
      const buy = preferredBuyOffer(b.prices, {
        eligible: (x) => x.priceGbp != null && x.inStock && x.perBallGbp != null,
        priceOf: (x) => x.perBallGbp,
      });
      const caption = <span className="block text-[11px] font-normal text-[var(--ink-muted)]">{p.retailer}, {packLabel(p)}</span>;
      if (buy && buy !== p) {
        return (
          <span className="font-mono-num font-bold text-[var(--ink)]">
            {formatPerBall(p.perBallGbp)}
            {caption}
            <RetailerLink url={buy.url} retailerId={buy.retailerId} className="font-medium text-[var(--accent)] hover:underline">{buy.retailer}</RetailerLink>
          </span>
        );
      }
      return <RetailerLink url={p.url} retailerId={p.retailerId} className="font-mono-num font-bold text-[var(--accent)] hover:underline">{formatPerBall(p.perBallGbp)}{caption}</RetailerLink>;
    } },
  { label: "Price per can", get: (b) => { const p = bestPerCan(b); return p ? <span className="font-mono-num">£{p.perCanGbp!.toFixed(2)}</span> : "—"; } },
  { label: "Type", get: (b) => b.specs.type.value ? (b.specs.type.value === "pressurised" ? "Pressurised" : "Pressureless") : notPub },
  { label: "Speed (stated)", get: (b) => b.specs.speedCategory.value ? TIER_LABEL[b.specs.speedCategory.value] : notPub },
  { label: "Brand ratings", get: (b) => { const s = b.specs; const bits = [s.speedRating.value != null && `speed ${s.speedRating.value}/10`, s.controlRating.value != null && `control ${s.controlRating.value}/10`, s.durabilityRating.value != null && `durability ${s.durabilityRating.value}/10`].filter(Boolean); return bits.length ? bits.join(", ") : notPub; } },
  { label: "Approvals", get: (b) => b.specs.approvals.value?.length ? b.specs.approvals.value.join(", ") : notPub },
  { label: "Felt", get: (b) => b.specs.felt.value ?? notPub },
  { label: "Core", get: (b) => b.specs.core.value ?? notPub },
  { label: "Internal pressure", get: (b) => b.specs.pressure.value ?? notPub },
  { label: "Balls per can", get: (b) => b.specs.ballsPerCan.value ?? notPub },
  { label: "Altitude version", get: (b) => b.specs.altitude.value ?? notPub },
  { label: "Lab bounce (254 cm drop)", get: (b) => b.lab[0] ? `${b.lab[0].bounceCm} cm` : notPub },
  { label: "Durability claims quoted", get: (b) => b.durabilityClaims.length },
];

export default async function BallComparePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { balls } = getBalls();
  const photos = getBallPhotos();
  const ids = idsFrom(sp);
  const chosen = ids.map((id) => balls.find((b) => b.id === id)).filter((b): b is Ball => Boolean(b));
  const pickers = Math.max(2, Math.min(MAX, chosen.length + 1));

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Padel balls", path: "/balls" }, { name: "Compare", path: "/balls/compare" }]} />
        <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">Compare padel balls</h1>

        <form method="get" action="/balls/compare" className="flex flex-wrap items-end gap-2 rounded-2xl rb-card p-4" aria-label="Choose balls to compare">
          {Array.from({ length: pickers }, (_, i) => (
            <label key={i} className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">
              Ball {i + 1}
              <select name="ids" defaultValue={chosen[i]?.id ?? ""} aria-label={`Ball ${i + 1}`} className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--ink)]">
                <option value="">—</option>
                {balls.map((b) => <option key={b.id} value={b.id}>{ballName(b)}</option>)}
              </select>
            </label>
          ))}
          <button type="submit" className="rounded-xl bg-[var(--volt)] px-4 py-2 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)] cursor-pointer">Compare</button>
        </form>

        {chosen.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">Pick two or more balls above, or tick &ldquo;Compare&rdquo; on the <Link href="/balls" className="font-semibold text-[var(--accent)] hover:underline">balls list</Link>.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl rb-card">
            <table className="w-full min-w-[640px] text-left text-sm" data-testid="ball-compare">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="w-44 px-4 py-3" />
                  {chosen.map((b) => {
                    const ph = photos.get(b.id);
                    return (
                      <th key={b.id} scope="col" className="px-4 py-3 align-bottom">
                        <BallPhoto src={ph?.src400 ?? null} alt={ballName(b)} cutout={ph?.cutout} className="h-16 w-16" />
                        <Link href={`/balls/${b.id}`} className="mt-2 block font-display text-base font-extrabold text-[var(--ink)] hover:text-[var(--accent)]">{ballName(b)}</Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.label} className="border-b border-[var(--border)] last:border-0 align-top">
                    <th scope="row" className="px-4 py-2.5 text-xs font-semibold text-[var(--ink-muted)]">{r.label}</th>
                    {chosen.map((b) => <td key={b.id} className="px-4 py-2.5 text-[var(--ink)]">{r.get(b)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-[var(--ink-faint)]">Hover a score for its basis; each ball&apos;s page shows every source and date.</p>
      </div>
    </div>
  );
}
