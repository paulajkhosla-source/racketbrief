import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getSlimCatalogue } from "@/lib/catalogue";
import { toPickerRacket } from "@/lib/slim";
import { OXDOG_UPGRADE_SLUG } from "@/lib/oxdogUpgrade";
import { getUpgradePairs } from "@/lib/seo";
import { pageMetadata } from "@/lib/site";
import { racketName } from "@/lib/jsonld";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { UpgradePicker } from "@/components/UpgradePicker";

export const metadata: Metadata = pageMetadata({
  title: "Padel Racket Upgrade Check: Is It Worth Switching?",
  description:
    "Tell us the padel racket you have and the one you're thinking of buying. We show what changes: balance, weight, stiffness, sweet spot, power, control and UK price.",
  path: "/upgrade",
});

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined);

export default async function UpgradeIndexPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const slim = getSlimCatalogue();
  const ids = new Set(slim.items.map((r) => r.id));
  const y = one(sp.y), x = one(sp.x);
  const pairs = getUpgradePairs();
  const popular = pairs.slice(0, 12);
  // Keep the search landing page linked even when it falls outside the first twelve.
  const oxdog = pairs.find((p) => p.slug === OXDOG_UPGRADE_SLUG);
  if (oxdog && !popular.includes(oxdog)) popular.push(oxdog);

  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Upgrade check", path: "/upgrade" }]} />
        <header className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Upgrade check</p>
          <h1 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
            I have one racket and I&apos;m thinking of another
          </h1>
          <p className="text-base leading-relaxed text-[var(--ink-muted)]">
            Pick your current racket and the one you&apos;re tempted by. You get a plain-English verdict on what changes: balance, weight, stiffness, sweet spot,
            power, control and UK price. It uses only published specs. Where a spec isn&apos;t published we say &ldquo;Unknown&rdquo; and the verdict is limited, never guessed.
          </p>
        </header>

        <UpgradePicker items={slim.items.map(toPickerRacket)} initialY={y && ids.has(y) ? y : null} initialX={x && ids.has(x) ? x : null} />

        {popular.length > 0 && (
          <section aria-labelledby="popular-heading" className="space-y-3">
            <h2 id="popular-heading" className="font-display text-lg font-bold text-[var(--ink)]">Popular upgrade checks</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {popular.map((p) => (
                <li key={p.slug}>
                  <Link href={`/upgrade/${p.slug}`} className="block rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--ink)] hover:border-[var(--volt)]">
                    <span className="text-[var(--ink-muted)]">From</span> {racketName(p.y)} <span className="text-[var(--ink-muted)]">to</span> {racketName(p.x)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-xs leading-relaxed text-[var(--ink-faint)]">
          Estimates come from our <Link href="/how-we-rank" className="font-semibold text-[var(--accent)] hover:underline">open feel rules</Link>, not measurements or playing tests.
          Sweet spot is read from shape. Nothing here is medical advice.
        </p>
      </div>
    </div>
  );
}
