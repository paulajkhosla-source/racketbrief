import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { Camera, ShieldCheck } from "lucide-react";
import { getCatalogue } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { formatDateUk } from "@/lib/format";
import { ImageCreditsTable, type CreditTableRow } from "@/components/ImageCreditsTable";
import { getBalls, getBallPhotos } from "@/lib/balls";
import { formatImageCredit } from "@/lib/photo";

export const metadata: Metadata = pageMetadata({
  title: "Image Credits",
  description:
    "Full source attribution, ownership notice and removal commitment for every product photo shown on RacketBrief.",
  path: "/image-credits",
});

export default function ImageCreditsPage() {
  const catalogue = getCatalogue();
  const manifest = getImageManifest();

  const racketById = new Map(catalogue.rackets.map((r) => [r.id, r]));
  const ballById = new Map(getBalls().balls.map((b) => [b.id, b]));
  const ballCredits = [...getBallPhotos().values()]
    .map((c) => ({ ...c, label: ballById.has(c.ballId) ? `${ballById.get(c.ballId)!.brand} ${ballById.get(c.ballId)!.model}` : c.ballId }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const rows: CreditTableRow[] = manifest.credits.map((c) => {
    const r = racketById.get(c.racketId);
    const racketLabel = r
      ? `${r.brand} ${r.model}${r.year ? ` (${r.year})` : ""}`
      : c.racketId;
    return {
      racketId: c.racketId,
      racketLabel,
      src400: c.src400,
      cutout: c.cutout,
      credit: c.credit,
      sourceName: c.sourceName,
      page: c.page,
      fetched: c.fetched,
    };
  });

  const coveragePct =
    catalogue.rackets.length > 0
      ? Math.round((rows.length / catalogue.rackets.length) * 1000) / 10
      : manifest.coverage;

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 space-y-8">
        <header className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 font-mono-num text-xs font-medium text-[var(--ink-muted)]">
            <Camera className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>
              {rows.length} product {rows.length === 1 ? "photo" : "photos"} ({coveragePct}% of{" "}
              {catalogue.rackets.length} rackets)
            </span>
            {manifest.generated && (
              <>
                <span>·</span>
                <span>Updated {formatDateUk(manifest.generated)}</span>
              </>
            )}
          </div>
          <h1 className="font-display text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Image credits
          </h1>
        </header>

        {/* Required ownership & 48-hour takedown notice */}
        <section className="rounded-3xl border border-[var(--volt)]/45 bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)] space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--volt)] px-3 py-1 text-xs font-bold text-[var(--volt-ink)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Rights &amp; removal notice
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--ink)]">
            Product photos are the property of the brands and shops named. They are shown for
            identification only. To request removal or a change,{" "}
            <Link href="/contact" className="font-semibold text-[var(--accent)] hover:underline">
              contact us
            </Link>
            ; we remove images within 48 hours.
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            Every entry below links back to the public page the image was read from and records the
            date it was fetched. See also our{" "}
            <Link href="/disclosure" className="font-semibold text-[var(--accent)] hover:underline">
              commercial disclosure
            </Link>
            {" "}and{" "}
            <Link href="/privacy" className="font-semibold text-[var(--accent)] hover:underline">
              privacy policy
            </Link>
            .
          </p>
        </section>

        <ImageCreditsTable rows={rows} />

        <section id="balls" aria-labelledby="ball-credits" className="space-y-3">
          <h2 id="ball-credits" className="font-display text-2xl font-extrabold text-[var(--ink)]">Padel ball photos</h2>
          <p className="text-sm text-[var(--ink-muted)]">
            {ballCredits.length} ball photos. Same rules as the racket photos: the brand&apos;s own image first, otherwise the UK shop&apos;s, each linked to the page it came from. Same 48-hour removal commitment.
          </p>
          <div className="overflow-x-auto rounded-2xl rb-card">
            <table className="w-full text-left text-xs" data-testid="ball-credits">
              <thead className="text-[11px] uppercase tracking-wider text-[var(--ink-faint)]">
                <tr><th className="px-4 py-2">Ball</th><th className="px-4 py-2">Credit</th><th className="px-4 py-2">Source page</th><th className="px-4 py-2">Fetched</th></tr>
              </thead>
              <tbody>
                {ballCredits.map((c) => (
                  <tr key={c.ballId} className="border-t border-[var(--border)]">
                    <td className="px-4 py-2"><Link href={`/balls/${c.ballId}`} className="font-medium text-[var(--ink)] hover:text-[var(--accent)]">{c.label}</Link></td>
                    <td className="px-4 py-2 text-[var(--ink-muted)]">{formatImageCredit(c.credit)}</td>
                    <td className="px-4 py-2">{c.page ? <a href={c.page} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{c.sourceName || "Page"}</a> : "—"}</td>
                    <td className="px-4 py-2 font-mono-num text-[var(--ink-muted)]">{formatDateUk(c.fetched)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
