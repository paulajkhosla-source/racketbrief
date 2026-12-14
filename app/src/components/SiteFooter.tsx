import React from "react";
import Link from "next/link";
import { BrandMark } from "./SiteHeader";
import { getCatalogueReport } from "@/lib/catalogue";
import { formatDateUk } from "@/lib/format";

export function SiteFooter() {
  const report = getCatalogueReport();
  const checkedDate = formatDateUk(report.lastRunDate);

  return (
    <footer className="no-print mt-20 border-t border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 sm:col-span-2 lg:col-span-6">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 rounded-lg">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-xl font-extrabold text-[var(--ink)]">RacketBrief</span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-[var(--ink-muted)]">
              Prices are a dated snapshot from public retailer pages. Specs come from brand and
              retailer pages; unknowns are marked, never guessed.
            </p>
            <p className="font-mono-num text-xs text-[var(--ink-muted)]">
              Last pipeline run: <strong className="text-[var(--ink)]">{checkedDate}</strong> ·{" "}
              {report.rackets} rackets · {report.brands} brands · {report.sourcesCount} public{" "}
              {report.sourcesCount === 1 ? "source" : "sources"} ({report.sourceListings} listings).
            </p>
            <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--ink-muted)]">
              Some UK shops are not included because their terms don&apos;t allow automated
              collection. Independent UK padel guide: rules choose, nothing is paid placement.
              RacketBrief itself sets no cookies; shops you click through to may set their own.
              Visit counts use anonymous, cookieless Vercel analytics only.
            </p>
          </div>

          <div className="space-y-2 lg:col-span-3">
            <h2 className="border-b border-[var(--border)] pb-3 text-sm font-bold text-[var(--ink)]">
              Find &amp; browse
            </h2>
            <ul className="text-sm [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline [&_a]:underline-offset-4">
              <li>
                <Link href="/find/first" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Buying my first racket
                </Link>
              </li>
              <li>
                <Link href="/find/upgrade" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Ready to upgrade
                </Link>
              </li>
              <li>
                <Link href="/find/like" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Like my racket
                </Link>
              </li>
              <li>
                <Link href="/rackets" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Browse all rackets
                </Link>
              </li>
              <li>
                <Link href="/balls" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Compare padel balls
                </Link>
              </li>
              <li>
                <Link href="/compare" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Compare side by side
                </Link>
              </li>
              <li>
                <Link href="/best" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  UK buying guides
                </Link>
              </li>
              <li>
                <Link href="/best/best-padel-rackets-for-beginners" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Best for beginners
                </Link>
              </li>
              <li>
                <Link href="/best/best-padel-rackets-under-100" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Rackets under £100
                </Link>
              </li>
              <li>
                <Link href="/brands" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Rackets by brand
                </Link>
              </li>
              <li>
                <Link href="/best#comparisons" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Popular comparisons
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 lg:col-span-3">
            <h2 className="border-b border-[var(--border)] pb-3 text-sm font-bold text-[var(--ink)]">
              Transparency
            </h2>
            <ul className="text-sm [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline [&_a]:underline-offset-4">
              <li>
                <Link href="/how-we-rank" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  How we rank &amp; feel model
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  About RacketBrief
                </Link>
              </li>
              <li>
                <Link href="/disclosure" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Disclosure
                </Link>
              </li>
              <li>
                <Link href="/affiliate-disclosure" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Affiliate disclosure
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  href="/image-credits"
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  Image credits
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
