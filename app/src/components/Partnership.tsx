import React from "react";

/**
 * RacketBrief × Sevenoaks Padel (7oP) partnership presentation, shown only under /7op.
 * Logos are Sevenoaks Padel's own files from sevenoakspadel.co.uk (Nov 2024 uploads):
 * extended wordmark "7oP-Logo-Extended-1" and stacked "7oP-Logo-Stacked".
 * The navy wordmark sits on a white chip so it stays legible in dark mode.
 */
const WORDMARK = "/partners/sevenoaks-padel-logo.png";
const MONOGRAM = "/partners/sevenoaks-padel-monogram.png";

export function PartnerWordmark({ className = "h-6" }: { className?: string }) {
  return (
    <span className="inline-flex items-center rounded-md bg-white px-1.5 py-1 ring-1 ring-black/10">
      {/* eslint-disable-next-line @next/next/no-img-element -- Static local brand asset, images are unoptimised. */}
      <img src={WORDMARK} width={577} height={129} alt="Sevenoaks Padel Club" className={`w-auto ${className}`} />
    </span>
  );
}

export function PartnerMonogram({ className = "h-8 w-8" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Static local brand asset, images are unoptimised.
    <img src={MONOGRAM} width={192} height={192} alt="Sevenoaks Padel Club" className={className} />
  );
}

/** Header lockup shown after the RacketBrief wordmark. */
export function HeaderPartnerLockup() {
  return (
    <span className="inline-flex items-center gap-1.5 sm:gap-2" data-testid="partner-lockup">
      <span aria-hidden="true" className="text-base font-semibold text-[var(--ink-muted)] sm:text-lg">
        ×
      </span>
      <span className="sm:hidden">
        <PartnerMonogram className="h-8 w-8" />
      </span>
      <span className="hidden sm:inline-flex">
        <PartnerWordmark className="h-6 lg:h-7" />
      </span>
      <span className="sr-only">in partnership with Sevenoaks Padel</span>
    </span>
  );
}

/** Slim partnership strip under the home page hero. */
export function PartnershipBand() {
  return (
    <aside aria-label="Partnership" className="border-b border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="mx-auto flex max-w-[77.5rem] flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 sm:py-3.5">
        <span className="inline-flex items-center gap-2.5">
          <PartnerMonogram className="h-9 w-9" />
          <PartnerWordmark className="h-6 sm:h-7" />
        </span>
        <p className="text-sm text-[var(--ink-muted)] sm:text-base">
          <strong className="font-semibold text-[var(--ink)]">RacketBrief × Sevenoaks Padel</strong>
          <span className="hidden sm:inline"> · </span>
          <span className="block sm:inline">In partnership with Sevenoaks Padel Club.</span>
        </p>
      </div>
    </aside>
  );
}

/** Footer partnership note. */
export function FooterPartnership() {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-1" data-testid="footer-partnership">
      <span className="inline-flex items-center gap-2">
        <PartnerMonogram className="h-8 w-8" />
        <PartnerWordmark className="h-6" />
      </span>
      <p className="max-w-[55ch] text-sm leading-relaxed text-[var(--ink-muted)]">
        RacketBrief is presented in partnership with Sevenoaks Padel. Picks stay independent:
        no brand or club pays to be listed or ranked.
      </p>
    </div>
  );
}

/** About page partnership panel, shown only on /7op/about. */
export function AboutPartnerPanel() {
  return (
    <section aria-labelledby="partner-heading" className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border)] p-5">
      <span className="inline-flex items-center gap-2.5">
        <PartnerMonogram className="h-12 w-12" />
        <PartnerWordmark className="h-8" />
      </span>
      <div className="space-y-1">
        <h2 id="partner-heading">RacketBrief × Sevenoaks Padel</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          RacketBrief is presented in partnership with Sevenoaks Padel Club. Our picks stay
          independent: no brand or club pays to be listed or ranked.
        </p>
      </div>
    </section>
  );
}
