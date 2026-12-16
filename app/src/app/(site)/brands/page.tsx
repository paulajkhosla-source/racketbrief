import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { getBrandPages } from "@/lib/seo";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { absUrl, pageMetadata } from "@/lib/site";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { ArrowUpRight } from "lucide-react";
import { getImageManifest } from "@/lib/images";
import { toCompareEntry } from "@/lib/compareEntry";
import { RacketPhoto } from "@/components/RacketPhoto";
import { SimilarRacketPhoto } from "@/components/SimilarRacketPhoto";
import { GuideBand } from "@/components/GuideBand";
import { GuideIllustration } from "@/components/GuideIllustration";
import styles from "@/app/(site)/best/guides.module.css";
import { JsonLd } from "@/components/JsonLd";

export const metadata: Metadata = pageMetadata({
  title: "Padel Racket Brands in the UK",
  description:
    "Every padel racket brand with a decent UK range in stock: Bullpadel, Adidas, NOX, HEAD, Siux, Wilson, Babolat and more. Dated UK prices and published specs.",
  path: "/brands",
});

export default function BrandsIndexPage() {
  const brands = getBrandPages().sort((a, b) => b.total - a.total);
  const { generatedAt } = getCatalogue();
  const manifest = getImageManifest();

  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <GuideBand
        title={<>UK padel racket <strong>brands</strong></>}
        crumbs={[{ name: "Home", path: "/" }, { name: "Brands", path: "/brands" }]}
        checked={formatDateUk(generatedAt)}
        art={<GuideIllustration />}
      >
        <span>8+ adult models in stock</span>
        <Link href="/rackets" className="rb-link py-2">Full catalogue</Link>
      </GuideBand>
      <div className={styles.wrap}>
        <ul className={styles.grid}>
          {brands.map((brand, i) => {
            const { racket } = brand.ranked.find(({ racket }) => manifest.byId.get(racket.id)?.cutout) ?? brand.ranked[0];
            const entry = toCompareEntry({ ...racket, photo: manifest.byId.get(racket.id) ?? null });
            return (
              <li key={brand.slug}>
                <Link href={brand.path} prefetch={false} className={styles.brand}>
                  <div className={styles.product} aria-hidden="true">
                    {i === 0 ? <RacketPhoto {...entry} variant="card" bare priority /> : (
                      <SimilarRacketPhoto entry={entry} className="absolute inset-0" />
                    )}
                  </div>
                  <span className={styles.name}>{brand.navLabel} <ArrowUpRight aria-hidden="true" /></span>
                  <span className="text-sm text-[var(--ink-muted)]">{brand.total} in stock · from {formatPriceGbp(brand.priceFrom)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <JsonLd data={buildItemListJsonLd("Padel racket brands in the UK", brands.map((b) => ({ name: `${b.navLabel} padel rackets`, path: b.path })), absUrl)} />
      </div>
    </div>
  );
}
