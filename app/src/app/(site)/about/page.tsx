import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/Information.module.css";
import { ArrowUpRight, Compass, Database, Scale, ShieldCheck } from "lucide-react";
import { Information, NextLinks, Topic } from "@/components/Information";
import { OPERATOR_NAME, PUBLIC_EMAIL, PUBLIC_MAILTO, pageMetadata } from "@/lib/site";
import { getCatalogueReport } from "@/lib/catalogue";
import type { ReactNode } from "react";
import { formatDateUk } from "@/lib/format";

export const metadata: Metadata = pageMetadata({
  title: "About RacketBrief",
  description:
    "An independent UK padel racket finder built on dated public specs, transparent rules and plain British English.",
  path: "/about",
});

/** `partnership` is set only by /7op/about and adds the club panel. */
export default function AboutPage({ partnership }: { partnership?: ReactNode } = {}) {
  const report = getCatalogueReport();
  const counts = [
    { label: "Rackets", count: report.rackets, href: "/rackets" },
    { label: "Brands", count: report.brands, href: "/brands" },
    { label: "UK in stock", count: report.withUkInStockPrice, href: "/rackets?ukStock=1" },
    { label: "Public sources", count: report.sourcesCount, href: "/disclosure" },
  ];

  return (
    <Information title={<>Honest UK <strong>padel advice.</strong></>} name="About RacketBrief"
      path="/about" icon={Compass} lead={
        <>
          <span>Independent guide run by {OPERATOR_NAME}</span>
          <a className="underline underline-offset-4" href={PUBLIC_MAILTO}>{PUBLIC_EMAIL}</a>
        </>
      }>
      <section aria-label="Current dataset snapshot" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2>Current catalogue snapshot</h2>
          <span className="text-sm text-[var(--ink-muted)]">{formatDateUk(report.lastRunDate)}</span>
        </div>
        <div className={styles.snapshot}>
          {counts.map(({ label, count, href }) => (
            <Link key={label} href={href} prefetch={false}>
              <strong>{count}</strong>
              <span>{label} <ArrowUpRight size={18} aria-hidden /></span>
            </Link>
          ))}
        </div>
        <p className="text-sm text-[var(--ink-muted)]">{report.sourceListings} listings · {report.multiSource} models cross-checked</p>
      </section>
      {partnership}
      <div className={styles.grid}>
        <Topic title="Independent picks" icon={ShieldCheck}>
          <p>We don’t sell rackets. Your answers and our published rules decide the shortlist.</p>
        </Topic>
        <Topic title="Check the source" icon={Database}>
          <p>Open any racket’s specs to see the sources, dates and disagreements. Missing values stay blank.</p>
        </Topic>
        <Topic title="Try before buying" icon={Scale}>
          <p>We estimate feel from specs. Weight can vary between rackets of the same model. Ask the shop to weigh yours.</p>
        </Topic>
      </div>
      <NextLinks links={[[ "/how-we-rank", "How we rank" ], ["/disclosure", "Disclosure"], ["/privacy", "Privacy"], ["/contact", "Contact"]]} />
    </Information>
  );
}
