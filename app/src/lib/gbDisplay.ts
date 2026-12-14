// Imported by the tabs. Keep the full rankings and evidence in gbTop10.ts on the server.
export type GbConfidence = "high" | "medium" | "low" | "none";

export interface GbDisplayPlayer {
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
}

export const NOT_CONFIRMED = "Not confirmed";

export function racketLabel(p: Pick<GbDisplayPlayer, "racketBrand" | "racketModel">): { text: string; kind: "model" | "brand" | "blank" } {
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

/** "M2" / "W4": the GB rank with a category prefix. */
export function rankTag(category: "men" | "women", rank: number): string {
  return `${category === "men" ? "M" : "W"}${rank}`;
}
