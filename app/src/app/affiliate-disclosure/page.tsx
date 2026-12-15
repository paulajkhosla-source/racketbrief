import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/Information.module.css";
import { HandCoins, ListOrdered } from "lucide-react";
import { Information, More, NextLinks } from "@/components/Information";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Affiliate disclosure",
  description:
    "Some links on RacketBrief may be affiliate links. RacketBrief may earn a commission at no extra cost; it doesn't affect rankings or specs.",
  path: "/affiliate-disclosure",
});

export default function AffiliateDisclosurePage() {
  return (
    <Information title={<>Affiliate <strong>disclosure</strong></>} name="Affiliate disclosure"
      path="/affiliate-disclosure" icon={HandCoins}>
      <blockquote>
        Some links on RacketBrief may be affiliate links. RacketBrief may earn a commission at no
        extra cost; it doesn&apos;t affect rankings or specs.
      </blockquote>
      <div className={styles.topic}>
        <h2><ListOrdered aria-hidden />Retailer order</h2>
        <p>Retailers we have an affiliate relationship with may be listed first; the lowest price is always shown.</p>
      </div>
      <div>
        <More title="Who pays the commission?">
          <p>If you click an affiliate link and buy, the retailer or its network may pay us a
            commission. You pay the same price either way.</p>
          <p>Commission plays no part in our rankings, scores, specifications or recommendations, which
            come from published specifications and are explained in{" "}
            <Link href="/how-we-rank">how we rank</Link>. We list a retailer whether or not it has an affiliate programme with us.
            Unknown specs stay blank and are never guessed.</p>
        </More>
        <More title="Sponsored links and cookies">
          <p>Affiliate links, when they are used, are marked as sponsored in the page code, and any
            page that carries one says so near the prices. We work with affiliate networks including
            Awin, CJ and Impact. Those networks may set their own cookies when you click an affiliate
            link; see our <Link href="/privacy">privacy page</Link>.</p>
        </More>
      </div>
      <NextLinks links={[[ "/contact", "Contact us" ], ["/disclosure", "Disclosure"], ["/how-we-rank", "How we rank"]]} />
    </Information>
  );
}
