// Serialisable view rows for ball pages (server -> client). Pure: no fs, so vitest can load it.
import type { Ball, BallScore } from "../../../engine/balls";
import { bestPerBall, bestPerCan, longevityScore, speedScore, ukInStock, ballName } from "../../../engine/balls";
import { preferredBuyOffer } from "./affiliate";

export interface BallRow {
  id: string;
  brand: string;
  model: string;
  name: string;
  photo: string | null;
  photoCutout: boolean;
  type: string | null;
  approvals: string[];
  speed: BallScore;
  longevity: BallScore;
  perBall: number | null;
  perBallPack: string | null;
  perBallRetailer: string | null;
  perBallRetailerId: string | null;
  perBallUrl: string | null;
  perBallPrimaryRetailer: string | null;
  perBallPrimaryRetailerId: string | null;
  perBallPrimaryUrl: string | null;
  perBallShipsFrom: string | null;
  perCan: number | null;
  inStock: boolean;
}

export function packLabel(p: { pack: string | null; cans: number | null; balls: number | null }): string {
  const parts: string[] = [];
  if (p.cans) parts.push(`${p.cans} can${p.cans === 1 ? "" : "s"}`);
  if (p.balls) parts.push(`${p.balls} balls`);
  return parts.join(", ") || p.pack || "pack not stated";
}

export function toBallRow(b: Ball, photo: { src400: string; cutout: boolean } | null): BallRow {
  const pb = bestPerBall(b);
  const pc = bestPerCan(b);
  const buy = preferredBuyOffer(b.prices, {
    eligible: (p) => p.priceGbp != null && p.inStock && p.perBallGbp != null,
    priceOf: (p) => p.perBallGbp,
  });
  const primaryDifferent = Boolean(buy && pb && buy !== pb);
  return {
    id: b.id,
    brand: b.brand,
    model: b.model,
    name: ballName(b),
    photo: photo?.src400 ?? null,
    photoCutout: photo?.cutout ?? false,
    type: b.specs.type.value,
    approvals: b.specs.approvals.value ?? [],
    speed: speedScore(b),
    longevity: longevityScore(b),
    perBall: pb?.perBallGbp ?? null,
    perBallPack: pb ? packLabel(pb) : null,
    perBallRetailer: pb?.retailer ?? null,
    perBallRetailerId: pb?.retailerId ?? null,
    perBallUrl: pb?.url ?? null,
    perBallPrimaryRetailer: primaryDifferent ? buy!.retailer : null,
    perBallPrimaryRetailerId: primaryDifferent ? buy!.retailerId : null,
    perBallPrimaryUrl: primaryDifferent ? buy!.url : null,
    perBallShipsFrom: pb?.shipsFrom ?? null,
    perCan: pc?.perCanGbp ?? null,
    inStock: ukInStock(b),
  };
}

export const SCORE_CONFIDENCE_LABEL = { independent: "Independent lab", brand: "Brand's own", retailer: "UK shop wording" } as const;

export function formatPerBall(v: number | null): string {
  return v == null ? "Price unavailable" : `£${v.toFixed(2)}`;
}
