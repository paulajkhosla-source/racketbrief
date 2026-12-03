import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Affiliate disclosure",
  description:
    "Some links on RacketBrief may be affiliate links. RacketBrief may earn a commission at no extra cost; it doesn't affect rankings or specs.",
  path: "/affiliate-disclosure",
});

export default function AffiliateDisclosurePage() {
  return (
    <div className="court-mesh min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed text-[var(--ink-muted)] sm:px-6 sm:py-14">
        <h1 className="font-display text-4xl font-extrabold text-[var(--ink)]">Affiliate disclosure</h1>
        <p className="font-semibold text-[var(--ink)]">
          Some links on RacketBrief may be affiliate links. RacketBrief may earn a commission at no
          extra cost; it doesn&apos;t affect rankings or specs.
        </p>
        <p>
          If you click an affiliate link and buy, the retailer or its network may pay us a
          commission. You pay the same price either way.
        </p>
        <p>
          Commission plays no part in our rankings, scores, specifications or recommendations, which
          come from published specifications and are explained in{" "}
          <Link href="/how-we-rank" className="font-semibold text-[var(--accent)] hover:underline">
            how we rank
          </Link>
          . We list a retailer whether or not it has an affiliate programme with us. Unknown specs
          stay blank and are never guessed.
        </p>
        <p>
          Retailers we have an affiliate relationship with may be listed first; the lowest price is always shown.
        </p>
        <p>
          Affiliate links, when they are used, are marked as sponsored in the page code, and any
          page that carries one says so near the prices. We work with affiliate networks including
          Awin, CJ and Impact. Those networks may set their own cookies when you click an affiliate
          link; see our{" "}
          <Link href="/privacy" className="font-semibold text-[var(--accent)] hover:underline">
            privacy page
          </Link>
          .
        </p>
        <p>
          Questions? See our{" "}
          <Link href="/contact" className="font-semibold text-[var(--accent)] hover:underline">
            contact page
          </Link>{" "}
          and the general{" "}
          <Link href="/disclosure" className="font-semibold text-[var(--accent)] hover:underline">
            disclosure
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
