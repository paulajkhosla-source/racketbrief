import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { OPERATOR_NAME, PUBLIC_EMAIL, PUBLIC_MAILTO, pageMetadata } from "@/lib/site";
import { Compass, Database, MessageSquareWarning, Shield } from "lucide-react";
import { getCatalogueReport } from "@/lib/catalogue";
import { formatDateUk } from "@/lib/format";

export const metadata: Metadata = pageMetadata({
  title: "About RacketBrief",
  description:
    "An independent UK padel racket finder built on dated public specs, transparent rules and plain British English.",
  path: "/about",
});

export default function AboutPage() {
  const report = getCatalogueReport();
  const checkedDate = formatDateUk(report.lastRunDate);

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-10">
        <header className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            About RacketBrief
          </p>
          <h1 className="font-display text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
            Honest UK padel racket advice, without the shopfront bias.
          </h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
            Buying a padel racket in the UK is noisier than it needs to be: hundreds of annual
            re-skins, vague claims about &ldquo;ultimate power and control&rdquo;, and specs that
            disagree from shop to shop. RacketBrief cuts through that in plain English.
          </p>
          <p className="text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
            RacketBrief is run by {OPERATOR_NAME}. It is an independent UK guide, not a shop,
            distributor or brand partner. Contact:{" "}
            <a href={PUBLIC_MAILTO} className="font-semibold text-[var(--accent)] hover:underline">
              {PUBLIC_EMAIL}
            </a>
            .
          </p>
        </header>

        {/* Live pipeline stats from data/catalogue/report.json */}
        <section aria-label="Current dataset snapshot" className="rounded-3xl rb-card p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              Current catalogue snapshot
            </h2>
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              Last pipeline run: <strong className="text-[var(--ink)]">{checkedDate}</strong>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[var(--bg-subtle)]/70 p-3.5">
              <div className="font-mono-num text-2xl font-extrabold text-[var(--ink)]">
                {report.rackets}
              </div>
              <div className="text-xs text-[var(--ink-muted)]">Rackets tracked</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)]/70 p-3.5">
              <div className="font-mono-num text-2xl font-extrabold text-[var(--ink)]">
                {report.brands}
              </div>
              <div className="text-xs text-[var(--ink-muted)]">Brands covered</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)]/70 p-3.5">
              <div className="font-mono-num text-2xl font-extrabold text-[var(--ink)]">
                {report.sourcesCount}
              </div>
              <div className="text-xs text-[var(--ink-muted)]">
                Public {report.sourcesCount === 1 ? "source" : "sources"} ({report.sourceListings}{" "}
                listings)
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)]/70 p-3.5">
              <div className="font-mono-num text-2xl font-extrabold text-[var(--emerald)]">
                {report.withUkInStockPrice}
              </div>
              <div className="text-xs text-[var(--ink-muted)]">UK in-stock today</div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            <strong>Coverage note:</strong> Some UK shops are not included because their terms
            don&apos;t allow automated collection. {report.multiSource} models in this snapshot are
            cross-checked across multiple sources.
          </p>
        </section>

        <div className="grid gap-5 sm:grid-cols-2">
          <section className="rounded-3xl rb-card p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--volt)] text-[var(--volt-ink)]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              Independent &amp; UK-focused
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              We are not a shop, distributor or brand partner. We track public UK retailer listings
              in pounds sterling (£), flag whether a shop ships from the UK or Spain, and stamp
              every price with the exact date it was checked.
            </p>
          </section>

          <section className="rounded-3xl rb-card p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Database className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              How the data is gathered
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              Specifications are read from public brand and UK retailer pages. Every single field
              carries its source URL, checked date and confidence level. When a brand or shop
              doesn&apos;t publish a number, we mark it &ldquo;Not published&rdquo; — never guessed.
              When two sources disagree, we surface the conflict openly.
            </p>
          </section>

          <section className="rounded-3xl rb-card p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              Coach-like tone, not a substitute for a coach
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              We write the way a good club coach talks between games: clear trade-offs, no hype,
              and happy to tell you &ldquo;don&apos;t buy yet&rdquo; if your current frame already
              fits. That said, we cannot watch your swing or diagnose elbow pain — speak to a
              qualified coach or physio for technique and injury advice.
            </p>
          </section>

          <section className="rounded-3xl rb-card p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--amber-soft)] text-[var(--amber)]">
              <MessageSquareWarning className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              Known limitations
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              Our feel scores are spec-based approximations rather than laboratory measurements.
              Manufacturing tolerances mean two rackets of the same model can vary by 10–15g; if
              your arm is sensitive, ask the retailer to weigh your specific unit before dispatch.
            </p>
          </section>
        </div>

        {/* Temporary Awin site-ownership verification. Remove once Awin confirms. */}
        <p className="text-sm text-[var(--ink-muted)]">HELLO AWIN</p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link
            href="/how-we-rank"
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--volt)] px-5 py-3 text-sm font-bold text-[var(--volt-ink)] hover:bg-[var(--volt-hover)]"
          >
            Inspect our ranking model →
          </Link>
          <Link
            href="/disclosure"
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
          >
            Read our disclosure
          </Link>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
          >
            Privacy policy
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--ink)] hover:border-[var(--ink)]/40"
          >
            Contact
          </Link>
        </div>
      </div>
    </div>
  );
}
