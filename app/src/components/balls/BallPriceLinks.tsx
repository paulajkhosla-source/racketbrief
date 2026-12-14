import React from "react";
import type { BallPrice } from "@engine/balls";
import { formatPerBall, packLabel } from "@/lib/ballView";
import { RetailerLink } from "../RetailerLink";

/** Keep each price per ball with its own retailer and pack size. */
export function BallPriceLinks({ offers }: { offers: BallPrice[] }) {
  if (!offers.length) return <span className="text-xs text-[var(--ink-muted)]">Price unavailable</span>;
  return (
    <div className="space-y-2">
      {offers.map((offer, i) => (
        <RetailerLink
          key={`${offer.url}-${i}`}
          offer={offer}
          className="block text-[11px] font-medium text-[var(--accent)] hover:underline"
        >
          <span className="font-mono-num text-base font-extrabold text-[var(--ink)]" data-testid={i === 0 ? "per-ball" : undefined}>
            {formatPerBall(offer.perBallGbp)}
          </span>{" "}per ball
          <span className="block">
            {offer.retailer} · {packLabel(offer)}
            {offer.shipsFrom && offer.shipsFrom !== "UK" && ` · ships from ${offer.shipsFrom}`}
          </span>
        </RetailerLink>
      ))}
    </div>
  );
}
