import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { getBrandPages } from "@/lib/seo";
import { buildItemListJsonLd } from "@/lib/jsonld";
import { absUrl, pageMetadata } from "@/lib/site";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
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
  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Brands", path: "/brands" }]} />
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Prices checked {formatDateUk(generatedAt)}</p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">Padel racket brands in the UK</h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)]">
            Brands with at least eight rackets in UK stock today. Smaller brands are in the{" "}
            <Link href="/rackets" className="font-semibold text-[var(--accent)] hover:underline">full catalogue</Link>.
          </p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((b) => (
            <li key={b.slug}>
              <Link href={b.path} className="flex h-full flex-col gap-1 rounded-2xl rb-card p-4 hover:-translate-y-0.5">
                <span className="font-display text-base font-bold text-[var(--ink)]">{b.navLabel} padel rackets</span>
                <span className="font-mono-num text-xs text-[var(--ink-muted)]">{b.total} in stock · from {formatPriceGbp(b.priceFrom)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <JsonLd data={buildItemListJsonLd("Padel racket brands in the UK", brands.map((b) => ({ name: `${b.navLabel} padel rackets`, path: b.path })), absUrl)} />
      </div>
    </div>
  );
}
