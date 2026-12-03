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
  /** Extra sourced evidence kept in the data but never displayed. */
  extraEvidence?: { claim: string; url: string; date: string; status: string }[];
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

/** A player is shown once at least a racket brand is known. Display-only: the data keeps all 20. */
export function isShown(p: GbPlayer): boolean {
  return Boolean(p.racketBrand);
}

/** Players to display, in GB rank order (rank numbers are kept so gaps stay honest). */
export function shownPlayers(list: GbPlayer[]): GbPlayer[] {
  return list.filter(isShown).sort((a, b) => a.rank - b.rank);
}

/** "M2" / "W4": the GB rank with a category prefix. */
export function rankTag(category: "men" | "women", rank: number): string {
  return `${category === "men" ? "M" : "W"}${rank}`;
}
