import data from "../../../data/gb-top10.json";

export type GbConfidence = "high" | "medium" | "low" | "none";

export interface GbPlayer {
  rank: number;
  player: string;
  racketBrand: string | null;
  racketModel: string | null;
  catalogueId: string | null;
  linkNote: string | null;
  confidence: GbConfidence;
  sourceUrl: string;
  sourceLabel?: string;
  sourceDate: string | null;
  checked: string;
  note: string;
}

export interface GbTop10Data {
  generatedAt: string;
  ranking: {
    basis: string;
    source: string;
    sourceUrl: string;
    corroboratedBy: string;
    rankingDate: string;
    checked: string;
    note: string;
  };
  men: GbPlayer[];
  women: GbPlayer[];
}

export const NOT_CONFIRMED = "Not confirmed";

export function getGbTop10(): GbTop10Data {
  return data as unknown as GbTop10Data;
}

/** What to show in the racket column: a model, a brand-only line, or the blank. */
export function racketLabel(p: GbPlayer): { text: string; kind: "model" | "brand" | "blank" } {
  if (p.racketBrand && p.racketModel) return { text: `${p.racketBrand} ${p.racketModel}`, kind: "model" };
  if (p.racketBrand) return { text: `${p.racketBrand} (model not confirmed)`, kind: "brand" };
  return { text: NOT_CONFIRMED, kind: "blank" };
}

export const CONFIDENCE_LABEL: Record<GbConfidence, string> = {
  high: "Confirmed",
  medium: "Likely",
  low: "Unsure",
  none: "",
};
