import { getCatalogue } from "./catalogue";
import {
  buildComparePairs,
  buildLandingPages,
  type ComparePair,
  type LandingPage,
} from "./landing";
import { buildUpgradePairs, type UpgradePair } from "./upgradePairs";

let cacheKey: unknown = null;
let landing: LandingPage[] = [];
let pairs: ComparePair[] = [];
let upgrades: UpgradePair[] = [];

function ensure() {
  const cat = getCatalogue();
  if (cacheKey === cat) return;
  landing = buildLandingPages(cat.rackets, cat.generatedAt);
  pairs = buildComparePairs(cat.rackets);
  upgrades = buildUpgradePairs(cat.rackets);
  cacheKey = cat;
}

export function getLandingPages(): LandingPage[] {
  ensure();
  return landing;
}

export function getGuidePages(): LandingPage[] {
  return getLandingPages().filter((p) => p.kind !== "brand");
}

export function getBrandPages(): LandingPage[] {
  return getLandingPages().filter((p) => p.kind === "brand");
}

export function getComparePairs(): ComparePair[] {
  ensure();
  return pairs;
}

export function comparePairsFor(racketId: string): ComparePair[] {
  return getComparePairs().filter((p) => p.a.id === racketId || p.b.id === racketId);
}

export function brandPageFor(brand: string): LandingPage | undefined {
  return getBrandPages().find((p) => p.navLabel === brand);
}

/** The limited, indexed set of upgrade pages (also pre-built at deploy). Any other valid pair still works but is noindex. */
export function getUpgradePairs(): UpgradePair[] {
  ensure();
  return upgrades;
}

export function upgradePairsFrom(racketId: string): UpgradePair[] {
  return getUpgradePairs().filter((p) => p.y.id === racketId);
}

export function upgradePairsTo(racketId: string): UpgradePair[] {
  return getUpgradePairs().filter((p) => p.x.id === racketId);
}
