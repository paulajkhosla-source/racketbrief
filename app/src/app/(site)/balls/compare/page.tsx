import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import type { Ball } from "@engine/balls";
import { bestPerCan, ballName, longevityScore, speedScore, TIER_LABEL } from "@engine/balls";
import { pageMetadata } from "@/lib/site";
import { getBalls, getBallPhotos } from "@/lib/balls";
import { ballPriceOffers } from "@/lib/ballView";
import { BallTrail, GuideBand } from "@/components/GuideBand";
import { ScoreChip } from "@/components/balls/ScoreChip";
import { formatDateUk } from "@/lib/format";
import styles from "@/components/balls/balls.module.css";
import { PriceDisclosure } from "@/components/RetailerLink";
import { BallPriceLinks } from "@/components/balls/BallPriceLinks";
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

type Row = { label: string; get: (b: Ball, offers: Ball["prices"]) => React.ReactNode };
const notPub = <span className="text-[var(--ink-faint)]">Not published</span>;
const ROWS: Row[] = [
  { label: "Speed", get: (b) => <ScoreChip name="Speed" score={speedScore(b)} compact /> },
  { label: "Longevity", get: (b) => <ScoreChip name="Longevity" score={longevityScore(b)} compact /> },
  { label: "Price per ball (UK, in stock)", get: (_, offers) => <BallPriceLinks offers={offers} /> },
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
  const { balls, generatedAt } = getBalls();
  const photos = getBallPhotos();
  const ids = idsFrom(sp);
  const chosen = ids.map((id) => balls.find((b) => b.id === id)).filter((b): b is Ball => Boolean(b));
  const priceLists = chosen.map((b) => ballPriceOffers(b));
  const pickers = Math.max(2, Math.min(MAX, chosen.length + 1));

  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <GuideBand
        title={<>Compare <strong>padel balls</strong></>}
        crumbs={[{ name: "Home", path: "/" }, { name: "Padel balls", path: "/balls" }, { name: "Compare", path: "/balls/compare" }]}
        checked={formatDateUk(generatedAt)}
        art={<BallTrail />}
      >
        <Link className="rb-link py-2" href="/balls">Browse all balls</Link>
      </GuideBand>
      <div className={styles.wrap}>
        <form method="get" action="/balls/compare" className={styles.choices} aria-label="Choose balls to compare">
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

        <PriceDisclosure prices={priceLists.flat()} className="mb-4 text-sm" />
        {chosen.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">Pick two or more balls above, or tick &ldquo;Compare&rdquo; on the <Link href="/balls" className="font-semibold text-[var(--accent)] hover:underline">balls list</Link>.</p>
        ) : (
          <div className={styles.scroller} role="region" aria-label="Ball comparison" tabIndex={0}>
            <table className={styles.compare} style={{ minWidth: `${4.75 + chosen.length * 6.25}rem` }} data-testid="ball-compare">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th scope="col" className="w-22 text-xs">Model</th>
                  {chosen.map((b, i) => {
                    const ph = photos.get(b.id);
                    return (
                      <th key={b.id} scope="col" className="px-4 py-3 align-top">
                        <div className={styles.stage}>
                          <BallPhoto src={ph?.src400 ?? null} alt="" cutout={ph?.cutout} priority={i === 0} />
                        </div>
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
                    {chosen.map((b, i) => <td key={b.id} className="px-4 py-2.5 text-[var(--ink)]">{r.get(b, priceLists[i])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
