import { Information, NextLinks } from "@/components/Information";
import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { Camera } from "lucide-react";
import { getCatalogue } from "@/lib/catalogue";
import { getImageManifest } from "@/lib/images";
import { formatDateUk } from "@/lib/format";
import { ImageCreditsTable, type CreditTableRow } from "@/components/ImageCreditsTable";
import { getBalls, getBallPhotos } from "@/lib/balls";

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
      id: c.racketId,
      label: racketLabel,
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
    <Information title={<>Image <strong>credits</strong></>} name="Image credits" path="/image-credits"
      icon={Camera} lead={
        <>
          <a href="#rackets" className="underline underline-offset-4">{rows.length} racket photos</a>
          <a href="#balls" className="underline underline-offset-4">{ballCredits.length} ball photos</a>
        </>
      }>
      <p className="max-w-2xl leading-relaxed">
        Product photos are the property of the brands and shops named. They are shown for
        identification only. <Link href="/contact">Request a change or removal</Link>.
        We remove images within 48 hours.
      </p>
      <section id="rackets" aria-labelledby="racket-credits" className="scroll-mt-20 space-y-4">
        <h2 id="racket-credits">Racket photos</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          {coveragePct}% of {catalogue.rackets.length} rackets
          {manifest.generated && <> · Updated {formatDateUk(manifest.generated)}</>}
        </p>
        <ImageCreditsTable rows={rows} />
      </section>
      <section id="balls" aria-labelledby="ball-credits" className="scroll-mt-20 space-y-4">
        <h2 id="ball-credits">Padel ball photos</h2>
        <ImageCreditsTable balls rows={ballCredits.map(({ ballId, label, src400, cutout, credit, sourceName, page, fetched }) =>
          ({ id: ballId, label, src400, cutout, credit, sourceName, page, fetched }))} />
      </section>
      <NextLinks links={[[ "/contact", "Request removal" ], ["/disclosure", "Commercial disclosure"], ["/privacy", "Privacy policy"]]} />
    </Information>
  );
}
