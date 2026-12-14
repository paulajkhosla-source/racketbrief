import data from "../../../data/gb-top10.json";
import type { GbDisplayPlayer } from "./gbDisplay";

export * from "./gbDisplay";

export interface GbPlayer extends GbDisplayPlayer {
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

export function getGbTop10(): GbTop10Data {
  return data as unknown as GbTop10Data;
}

/** A player is shown once at least a racket brand is known. Display-only: the data keeps all 20. */
export function isShown(p: Pick<GbPlayer, "racketBrand">): boolean {
  return Boolean(p.racketBrand);
}

/** Players to display, in GB rank order (rank numbers are kept so gaps stay honest). */
export function shownPlayers<T extends Pick<GbPlayer, "racketBrand" | "rank">>(list: T[]): T[] {
  return list.filter(isShown).sort((a, b) => a.rank - b.rank);
}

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
