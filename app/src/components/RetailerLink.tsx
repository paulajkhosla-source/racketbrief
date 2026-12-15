import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { PriceSnapshot } from "@engine/types";
import { AFFILIATE_DISCLOSURE_LINE, hasAffiliateLink, outboundLink, type OfferLike } from "@/lib/affiliate";
import { formatDateUk, formatPriceGbp } from "@/lib/format";

export function RetailerLink({
  offer,
  className,
  children,
}: {
  offer: OfferLike;
  className?: string;
  children: React.ReactNode;
}) {
  const link = outboundLink(offer.url, offer.retailerId);
  return (
    <a href={link.href} target="_blank" rel={link.rel} className={className}>
      {children}
      {link.affiliate && <span className="text-[11px] font-semibold"> · Affiliate link</span>}
    </a>
  );
}

export function PriceDisclosure({
  prices,
  className = "text-xs text-[var(--ink-muted)]",
}: {
  prices: OfferLike[];
  className?: string;
}) {
  if (!hasAffiliateLink(prices)) return null;
  return (
    <p className={className}>
      <span data-testid="affiliate-disclosure-line">{AFFILIATE_DISCLOSURE_LINE}</span>{" "}
      <Link href="/affiliate-disclosure" className="font-semibold underline">
        Affiliate disclosure
      </Link>
    </p>
  );
}

export function RacketPriceLinks({ offers, showDate }: { offers: PriceSnapshot[]; showDate?: boolean }) {
  return (
    <>
      <div data-testid="best-price" className="font-mono-num text-base font-extrabold text-[var(--ink)]">
        {formatPriceGbp(offers[0]?.priceGbp)}
      </div>
      {offers.map((offer, i) => (
        <div key={`${offer.url}-${i}`}>
          <RetailerLink
            offer={offer}
            className="inline-flex flex-wrap items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
          >
            {offer.retailer}{i > 0 && ` · ${formatPriceGbp(offer.priceGbp)}`}
            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
          </RetailerLink>
          {showDate && (
            <div className="font-mono-num text-[10px] text-[var(--ink-faint)]">Checked {formatDateUk(offer.checked)}</div>
          )}
        </div>
      ))}
    </>
  );
}
