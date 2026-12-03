import React from "react";
import Link from "next/link";
import { AFFILIATE_DISCLOSURE_LINE, hasAffiliateLink, outboundLink } from "@/lib/affiliate";

export function RetailerLink({
  url,
  retailerId,
  className,
  children,
}: {
  url: string;
  retailerId?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const link = outboundLink(url, retailerId);
  return (
    <a href={link.href} target="_blank" rel={link.rel} className={className}>
      {children}
    </a>
  );
}

export function PriceDisclosure({
  prices,
  className = "text-xs text-[var(--ink-muted)]",
}: {
  prices: Array<{ url: string; retailerId?: string }>;
  className?: string;
}) {
  if (!hasAffiliateLink(prices)) return null;
  return (
    <p className={className} data-testid="affiliate-disclosure-line">
      {AFFILIATE_DISCLOSURE_LINE}{" "}
      <Link href="/affiliate-disclosure" className="font-semibold underline">
        Affiliate disclosure
      </Link>
    </p>
  );
}
