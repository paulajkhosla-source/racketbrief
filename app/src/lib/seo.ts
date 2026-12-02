import { getCatalogue } from "./catalogue";
import {
  buildComparePairs,
  buildLandingPages,
  type ComparePair,
  type LandingPage,
} from "./landing";

let cacheKey: unknown = null;
let landing: LandingPage[] = [];
let pairs: ComparePair[] = [];

function ensure() {
  const cat = getCatalogue();
  if (cacheKey === cat) return;
  landing = buildLandingPages(cat.rackets, cat.generatedAt);
  pairs = buildComparePairs(cat.rackets);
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
