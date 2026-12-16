import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { getCatalogue } from "@/lib/catalogue";
import { getBrandPages } from "@/lib/seo";
import { absUrl, pageMetadata } from "@/lib/site";
import { formatDateUk, formatPriceGbp } from "@/lib/format";
import { buildItemListJsonLd, racketName } from "@/lib/jsonld";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { LandingRacketRow, rankedSelection } from "@/components/LandingRacketRow";
import { PriceDisclosure } from "@/components/RetailerLink";
import { Lineup, RankedGrid } from "./RankedGrid";
import styles from "./brand.module.css";

export const dynamicParams = false;

export async function generateStaticParams() {
  return getBrandPages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getBrandPages().find((p) => p.slug === slug);
  if (!page) return { title: "Brand not found" };
  return pageMetadata({ title: page.metaTitle, description: page.description, path: page.path });
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brands = getBrandPages();
  const page = brands.find((p) => p.slug === slug);
  if (!page) notFound();

  const checked = formatDateUk(getCatalogue().generatedAt);
  const { featured, offers, more } = rankedSelection(page);
  // Feature the leader and two different models from across the price range.
  const cutouts = featured.flatMap(({ entry, price }) => entry.photo?.cutout ? [{ src: entry.photo.src400, price }] : []);
  const [lead, ...others] = cutouts;
  others.sort((a, b) => a.price - b.price);
  const lineup = [lead, others[0], others[others.length - 1]].slice(0, cutouts.length);

  return (
    <div className="bg-[var(--bg-elevated)] pb-12">
      <div className={styles.hero}>
        <div className={`${styles.wrap} ${styles.spread}`}>
          <div className={styles.timeline}>
            <Breadcrumbs crumbs={[
              { name: "Home", path: "/" },
              { name: "Brands", path: "/brands" },
              { name: page.navLabel, path: page.path },
            ]} />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <CalendarDays size={14} aria-hidden="true" /> UK stock · {checked}
            </span>
          </div>
          <h1 className={styles.title}>
            <span>{page.navLabel}</span> padel rackets<span className="sr-only"> in the UK</span>
          </h1>
          {lineup.length > 0 && <Lineup sources={lineup.map(({ src }) => src)} />}
          <div className={styles.stats}>
            <PriceDisclosure prices={offers} className="mb-3 text-sm" />
            <div className={styles.range}>
              <Link href={page.seeAllHref} prefetch={false}>
                {page.total} adult models <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <span>{formatPriceGbp(page.priceFrom)} – {formatPriceGbp(page.priceTo)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.wrap}>
        <RankedGrid
          basis={
            <p className="max-w-2xl pb-3 text-sm leading-relaxed text-[var(--ink-muted)]">
              {page.basis}{" "}
              <Link className="rb-link" href="/how-we-rank">Scoring rules</Link>{" · "}
              <Link className="rb-link" href="/disclosure">Disclosure</Link>
            </p>
          }
          cards={featured.map((item, index) => ({
            id: item.racket.id,
            price: item.price,
            content: <LandingRacketRow item={item} index={index} checked={checked} />,
          }))}
        />

        {more.length > 0 && (
          <details className="rb-details rb-details-block mt-8 border-y border-[var(--border-strong)]">
            <summary className="cursor-pointer py-5 font-display text-xl font-extrabold">
              Next {more.length} in the ranking
            </summary>
            <ul className="grid gap-x-8 pb-4 sm:grid-cols-2">
              {more.map(({ racket, price }, i) => (
                <li key={racket.id}>
                  <Link href={`/rackets/${racket.id}`} prefetch={false} className="flex items-baseline gap-3 py-3 text-sm hover:underline">
                    <span className="text-[var(--ink-muted)]">#{featured.length + i + 1}</span>
                    {racketName(racket)}
                    <strong className="ml-auto">{formatPriceGbp(price)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-bold">
          <Link href={page.seeAllHref} className="inline-flex items-center gap-2 rounded-full bg-[var(--volt)] px-5 py-3 text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]">
            Browse all {page.navLabel} rackets <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <Link href="/find/upgrade" className="rb-link py-3">Get a personal shortlist</Link>
        </div>
        <details className="rb-details mt-4">
          <summary className="cursor-pointer py-3 text-sm font-semibold">More brands and guides</summary>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {brands.filter((p) => p.slug !== page.slug).map((p) => (
              <li key={p.path}><Link href={p.path} prefetch={false} className="rb-link inline-block py-3">{p.navLabel}</Link></li>
            ))}
            <li><Link href="/best" className="rb-link inline-block py-3">All guides</Link></li>
          </ul>
        </details>
        <JsonLd data={buildItemListJsonLd(
          page.h1,
          featured.map(({ racket }) => ({ name: racketName(racket), path: `/rackets/${racket.id}` })),
          absUrl,
        )} />
      </div>
    </div>
  );
}
