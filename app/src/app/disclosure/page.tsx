import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { CalendarClock, Cookie, Link2Off, Lock, ShieldCheck, Tag } from "lucide-react";
import { getCatalogueReport } from "@/lib/catalogue";
import { formatDateUk } from "@/lib/format";

export const metadata: Metadata = pageMetadata({
  title: "Disclosure & Privacy",
  description:
    "Commercial disclosure and ASA/CAP commitment for RacketBrief. The privacy policy is at /privacy.",
  path: "/disclosure",
});

export default function DisclosurePage() {
  const report = getCatalogueReport();
  const checkedDate = formatDateUk(report.lastRunDate);

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-8">
        <header className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Independence &amp; privacy
          </p>
          <h1 className="font-display text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Disclosure &amp; privacy
          </h1>
        </header>

        {/* Verbatim ASA/CAP-style disclosure */}
        <section className="rounded-3xl border border-[var(--volt)]/50 bg-[var(--bg-elevated)] p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--volt)] px-3 py-1 text-xs font-bold text-[var(--volt-ink)]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ASA / CAP Commercial disclosure
          </div>
          <blockquote className="font-display text-xl font-bold leading-snug text-[var(--ink)] sm:text-2xl">
            &ldquo;Some links to retailers may be affiliate links. If you buy through one, we may
            earn a commission at no extra cost to you. It never changes specs or our rankings, and
            the cheapest price is always shown.&rdquo;
          </blockquote>

          <ul className="grid gap-3 pt-2 sm:grid-cols-3 text-xs leading-relaxed">
            <li className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[var(--ink)]">
                <Link2Off className="h-3.5 w-3.5 text-[var(--emerald)]" aria-hidden="true" />
                Some links may be affiliate links
              </div>
              <p className="text-[var(--ink-muted)]">
                Some retailer links may be affiliate links. Where one is used, the price list says so
                just above it. Other retailer links are plain URLs with no commission or tracking
                tags. See{" "}
                <Link href="/affiliate-disclosure" className="font-semibold underline">
                  Affiliate disclosure
                </Link>
                .
              </p>
            </li>
            <li className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[var(--ink)]">
                <CalendarClock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                Dated price snapshot
              </div>
              <p className="text-[var(--ink-muted)]">
                Prices are a dated snapshot from public retailer pages (last checked{" "}
                <strong className="text-[var(--ink)]">{checkedDate}</strong>). Always confirm live
                price and delivery at checkout.
              </p>
            </li>
            <li className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[var(--ink)]">
                <Tag className="h-3.5 w-3.5 text-[var(--amber)]" aria-hidden="true" />
                Disclosure next to prices
              </div>
              <p className="text-[var(--ink-muted)]">
                Wherever an affiliate link appears, a short disclosure line sits above the prices,
                and the link is marked as sponsored. Affiliate links never alter ranking order.
              </p>
            </li>
          </ul>
        </section>

        {/* Privacy breakdown */}
        <div className="grid gap-5 sm:grid-cols-3">
          <section className="rounded-3xl rb-card p-6 space-y-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
              <Cookie className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">Cookies</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              RacketBrief itself sets no cookies; shops you click through to may set their own.
              Theme preference uses local browser storage only, and your temporary compare tray
              uses session storage that clears when you close the tab.
            </p>
          </section>

          <section className="rounded-3xl rb-card p-6 space-y-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Link2Off className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">Anonymous analytics</h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              We use Vercel Web Analytics and Speed Insights. Both are anonymous and cookieless:
              they count visits, page views and load performance without cookies, advertising
              identifiers or a consent banner, and cannot identify you. There are no advertising
              pixels, no account sign-ups, and fonts are self-hosted.
            </p>
          </section>

          <section className="rounded-3xl rb-card p-6 space-y-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--ink)]">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              Answers live in the URL
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              Your quiz choices are encoded directly into the page address (for example{" "}
              <code className="font-mono-num text-xs">/results?path=first&amp;budgetMax=150</code>).
              Share the link with a partner or bookmark it — nothing is saved in a database.
            </p>
          </section>
        </div>

        <section className="rounded-3xl rb-card p-6 space-y-2 text-sm text-[var(--ink-muted)]">
          <h2 className="font-display text-lg font-bold text-[var(--ink)]">
            Price, specification &amp; coverage accuracy
          </h2>
          <p className="leading-relaxed">
            Prices are a dated snapshot from public retailer pages. Stock status and prices can
            change after our check date — always confirm the live price, shipping origin and return
            policy on the retailer&apos;s website before buying. Specs come from brand and retailer
            pages; unknowns are marked, never guessed. Some UK shops are not included because their
            terms don&apos;t allow automated collection.
          </p>
        </section>

        <section className="rounded-3xl rb-card p-6 space-y-2 text-sm text-[var(--ink-muted)]" id="balls" data-testid="balls-sources">
          <h2 className="font-display text-lg font-bold text-[var(--ink)]">Padel balls: where the data comes from</h2>
          <p className="leading-relaxed">
            Ball listings come from the same terms-checked public sources as the rackets: PDHSports, Everything Padel, Padel Market,
            Corta Padel and Wilson for UK prices, plus the NOX, Siux and Bullpadel brand stores for brand specs. Bullpadel&apos;s own
            ball pages supply its speed, control and durability ratings. Price per ball is the listing price divided by the pack size the
            listing states; listings that don&apos;t state a pack size are shown but left out of the per-ball sums.
          </p>
          <p className="leading-relaxed">
            Independent durability and speed results are quoted from one published lab test:{" "}
            <a href="https://www.testfakta.com/en/sports-leisure/article/lab-test-reveals-best-padel-balls?language_content_entity=en" target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--accent)] hover:underline">
              Testfakta, &ldquo;Lab test reveals the best padel balls&rdquo; (Aug 2023)
            </a>
            , tested by the FIP-accredited IBV laboratory in Valencia. We attach a result only where the tested model name matches the ball sold
            today, and we show the test date on each ball&apos;s page. Newer versions of the same ball may differ; the result applies to the version tested.
            Template shop speed labels (for example Everything Padel&apos;s Fast / Medium / Slow) are shown as a low-confidence shop label but are not used
            for the speed score. Marketing claims such as &ldquo;long-lasting&rdquo; are quoted but never scored.
          </p>
        </section>

        <div className="flex flex-wrap items-center gap-5 pt-2">
          <Link
            href="/privacy"
            className="text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Read the privacy policy →
          </Link>
          <Link
            href="/contact"
            className="text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
          >
            Contact us →
          </Link>
          <Link
            href="/how-we-rank"
            className="text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
          >
            See how the recommendation rules work →
          </Link>
          <Link
            href="/image-credits"
            className="text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
          >
            View product image credits &amp; removal notice →
          </Link>
        </div>
      </div>
    </div>
  );
}
