import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getSlimCatalogue } from "@/lib/catalogue";
import { toPickerRacket } from "@/lib/slim";
import { OXDOG_UPGRADE_SLUG } from "@/lib/oxdogUpgrade";
import { getUpgradePairs } from "@/lib/seo";
import { pageMetadata } from "@/lib/site";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { formatDateUk } from "@/lib/format";
import { CourtKit, Illustration } from "@/components/HomeEntryCards";
import { SimilarRacketPhoto } from "@/components/SimilarRacketPhoto";
import { toCompareEntry } from "@/lib/compareEntry";
import styles from "@/components/Comparison.module.css";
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
  const byId = new Map(slim.items.map((r) => [r.id, r]));
  const y = one(sp.y), x = one(sp.x);
  const pairs = getUpgradePairs();
  const popular = pairs.slice(0, 12);
  // Keep the search landing page linked even when it falls outside the first twelve.
  const oxdog = pairs.find((p) => p.slug === OXDOG_UPGRADE_SLUG);
  if (oxdog && !popular.includes(oxdog)) popular.push(oxdog);

  return (
    <div className={styles.page}>
      <div className={styles.masthead}>
        <div className={styles.wrap}>
          <CourtKit />
          <div>
            <Breadcrumbs crumbs={[{ name: "Home", path: "/" }, { name: "Upgrade check", path: "/upgrade" }]} />
            <h1>Thinking of another racket?</h1>
            <p>UK stock · {formatDateUk(slim.generatedAt)}</p>
          </div>
          <Illustration index={3} />
        </div>
      </div>
      <div className={styles.wrap}>
        <UpgradePicker items={slim.items.map(toPickerRacket)}
          initialY={y && byId.has(y) ? y : null} initialX={x && byId.has(x) ? x : null} />

        {popular.length > 0 && (
          <section aria-labelledby="popular-heading">
            <h2 id="popular-heading" className={styles.heading}>Popular upgrade checks</h2>
            <ul className={styles.popular}>
              {popular.map((p) => (
                <li key={p.slug}>
                  <Link href={`/upgrade/${p.slug}`} prefetch={false}>
                    <span className={styles.duo} aria-hidden>
                      {[p.y, p.x].map((r) => {
                        const item = byId.get(r.id);
                        return item && <SimilarRacketPhoto key={r.id} entry={toCompareEntry(item)} className="size-full" />;
                      })}
                    </span>
                    <span>
                      <span className="sr-only">From </span>
                      {p.y.brand} {p.y.model} {p.y.year}
                      <span className="block py-1">
                        <ArrowRight size={15} aria-hidden />
                        <span className="sr-only"> to </span>
                      </span>
                      {p.x.brand} {p.x.model} {p.x.year}
                    </span>
                    <ArrowUpRight aria-hidden size={16} className="shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className={styles.note}>
          Our <Link href="/how-we-rank" className="rb-link">feel rules</Link> use published specs.
          Missing specs limit the verdict. Nothing here is medical advice.
        </p>
      </div>
    </div>
  );
}
