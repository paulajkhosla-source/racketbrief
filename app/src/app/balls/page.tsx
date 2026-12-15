import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { absUrl, pageMetadata } from "@/lib/site";
import { getBalls, getBallPhotos } from "@/lib/balls";
import { toBallRow } from "@/lib/ballView";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { formatDateUk } from "@/lib/format";
import { BallTrail, GuideBand } from "@/components/GuideBand";
import styles from "@/components/balls/balls.module.css";
import { JsonLd } from "@/components/JsonLd";
import { BallBrowser } from "@/components/balls/BallBrowser";

export const metadata: Metadata = pageMetadata({
  title: "Compare UK Padel Balls: Speed, Durability, Price per Ball",
  description: "Every padel ball sold by our UK sources, compared on speed, durability evidence, approvals and lowest UK price per ball. Unknowns marked, never guessed.",
  path: "/balls",
});

export default function BallsPage() {
  const { balls, brands, generatedAt, guides } = getBalls();
  const photos = getBallPhotos();
  const rows = balls.map((b) => toBallRow(b, photos.get(b.id) ?? null));
  const approvals = [...new Set(rows.flatMap((r) => r.approvals))].sort();
  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <GuideBand
        title={<>Padel balls <strong>compared</strong></>}
        crumbs={[{ name: "Home", path: "/" }, { name: "Padel balls", path: "/balls" }]}
        checked={formatDateUk(generatedAt)}
        art={<BallTrail />}
      >
        {guides.map((g) => (
          <Link key={g.slug} href={g.path} prefetch={false} className="rb-link py-2">
            {g.h1.split(" padel balls")[0]}
          </Link>
        ))}
      </GuideBand>
      <div className={styles.wrap}>
        <details className="rb-details mb-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
          <summary className="cursor-pointer py-3 font-semibold">How we score {balls.length} balls</summary>
          <p>Independent tests come first. We also use brand ratings for longevity, and brand or original shop wording for speed.
            We exclude shop template labels and marketing claims about durability. Each score shows its source.</p>
          <p className="mt-2">Prices show the lowest in-stock UK cost per ball for packs of known size.{" "}
            <Link href="/disclosure" className="rb-link">Sources and disclosure</Link>
          </p>
        </details>
        <BallBrowser rows={rows} brands={brands} approvals={approvals} />
        <JsonLd data={buildItemListJsonLd("UK padel balls", rows.map((r) => ({ name: r.name, path: `/balls/${r.id}` })), absUrl)} />
      </div>
    </div>
  );
}
