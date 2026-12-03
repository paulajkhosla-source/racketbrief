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
export function racketLabel(p: Pick<GbPlayer, "racketBrand" | "racketModel">): { text: string; kind: "model" | "brand" | "blank" } {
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
export function isShown(p: Pick<GbPlayer, "racketBrand">): boolean {
  return Boolean(p.racketBrand);
}

/** Players to display, in GB rank order (rank numbers are kept so gaps stay honest). */
export function shownPlayers<T extends Pick<GbPlayer, "racketBrand" | "rank">>(list: T[]): T[] {
  return list.filter(isShown).sort((a, b) => a.rank - b.rank);
}

/** "M2" / "W4": the GB rank with a category prefix. */
export function rankTag(category: "men" | "women", rank: number): string {
  return `${category === "men" ? "M" : "W"}${rank}`;
}

/** The only fields the homepage section displays or links. Notes and extra evidence never leave the server. */
export type GbDisplayPlayer = Pick<
  GbPlayer,
  | "rank"
  | "player"
  | "racketBrand"
  | "racketModel"
  | "catalogueId"
  | "linkNote"
  | "confidence"
  | "sourceUrl"
  | "sourceLabel"
  | "sourceDate"
  | "checked"
>;

function toDisplay(p: GbPlayer): GbDisplayPlayer {
  const d: GbDisplayPlayer = {
    rank: p.rank,
    player: p.player,
    racketBrand: p.racketBrand,
    racketModel: p.racketModel,
    catalogueId: p.catalogueId,
    linkNote: p.linkNote,
    confidence: p.confidence,
    sourceUrl: p.sourceUrl,
    sourceDate: p.sourceDate,
    checked: p.checked,
  };
  if (p.sourceLabel) d.sourceLabel = p.sourceLabel;
  return d;
}

/** Server-side filter: only shown players, only displayed fields. Hidden players are not sent to the browser. */
export function getGbDisplay(): { men: GbDisplayPlayer[]; women: GbDisplayPlayer[] } {
  const g = getGbTop10();
  return { men: shownPlayers(g.men).map(toDisplay), women: shownPlayers(g.women).map(toDisplay) };
}
