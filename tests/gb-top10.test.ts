import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { getGbTop10, getGbDisplay, racketLabel, shownPlayers, rankTag, NOT_CONFIRMED, type GbPlayer } from "../app/src/lib/gbTop10";

const rackets = (JSON.parse(readFileSync("data/catalogue/rackets.json", "utf8")) as { rackets: { id: string }[] }).rackets;
const ids = new Set(rackets.map((r) => r.id));
const gb = getGbTop10();
const all: GbPlayer[] = [...gb.men, ...gb.women];
const BANNED_HOSTS = /expresspadel|padelhq|starvie|tecnifibre\.com|kombat|babolat\.com|kuikma/i;

describe("GB top 10 data", () => {
  it("has ten ranked men and ten ranked women with unique names", () => {
    for (const list of [gb.men, gb.women]) {
      expect(list.map((p) => p.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    }
    expect(new Set(all.map((p) => p.player)).size).toBe(20);
  });

  it("dates the ranking and names its source", () => {
    expect(gb.ranking.rankingDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(gb.ranking.sourceUrl).toMatch(/^https:\/\//);
  });

  it("gives every player a source URL, a checked date and a valid confidence", () => {
    for (const p of all) {
      expect(p.sourceUrl, p.player).toMatch(/^https:\/\//);
      expect(p.checked, p.player).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(["high", "medium", "low", "none"]).toContain(p.confidence);
      expect(p.sourceUrl, p.player).not.toMatch(BANNED_HOSTS);
    }
  });

  it("never records a racket with no confidence, or a blank racket with confidence", () => {
    for (const p of all) {
      if (!p.racketBrand) {
        expect(p.racketModel, p.player).toBeNull();
        expect(p.catalogueId, p.player).toBeNull();
        expect(p.confidence, p.player).toBe("none");
      } else {
        expect(p.confidence, p.player).not.toBe("none");
      }
    }
  });

  it("links only to rackets that exist in the catalogue, and only when a model is named", () => {
    const linked = all.filter((p) => p.catalogueId);
    expect(linked.length).toBeGreaterThan(0);
    for (const p of linked) {
      expect(ids.has(p.catalogueId as string), `${p.player} -> ${p.catalogueId}`).toBe(true);
      expect(p.racketModel, p.player).toBeTruthy();
    }
  });

  it("shows blanks as 'Not confirmed' and brand-only rackets without inventing a model", () => {
    const blank = all.find((p) => !p.racketBrand)!;
    expect(racketLabel(blank)).toEqual({ text: NOT_CONFIRMED, kind: "blank" });
    const brandOnly = all.find((p) => p.racketBrand && !p.racketModel)!;
    expect(racketLabel(brandOnly).text).toBe(`${brandOnly.racketBrand} (model not confirmed)`);
    const full = all.find((p) => p.racketBrand && p.racketModel)!;
    expect(racketLabel(full).text).toBe(`${full.racketBrand} ${full.racketModel}`);
  });

  it("records Nikhil Mohindra on the newest Bullpadel Hack, on Paul's say-so, linked to an exact catalogue match", () => {
    const n = gb.men.find((p) => p.player === "Nikhil Mohindra")!;
    expect(n.racketBrand).toBe("Bullpadel");
    expect(n.racketModel).toBe("Hack 05");
    expect(n.catalogueId).toBe("bullpadel-hack-05-2027");
    expect(n.confidence).toBe("high");
    expect(n.sourceLabel).toMatch(/Paul Khosla/);
    expect(n.sourceDate).toBe("2026-12-03");
  });

  it("does not link a model to a different catalogue model (Bewley's Ultimate Tour is not the Tour X)", () => {
    const b = gb.men.find((p) => p.player === "Jake Bewley")!;
    expect(b.racketModel).toBe("Ultimate Tour");
    expect(b.catalogueId).toBeNull();
  });
  it("records Tia Norton's spoken NOX Genius 12K without linking a guessed catalogue year", () => {
    const t = gb.women.find((p) => p.player === "Tia Louisa Norton")!;
    expect(t.racketBrand).toBe("NOX");
    expect(t.racketModel).toBe("AT10 Genius 12K");
    expect(t.catalogueId).toBeNull();
    expect(t.confidence).toBe("medium");
    expect(t.sourceUrl).toContain("youtube.com");
    expect(t.sourceDate).toBe("2025-10-18");
  });

  it("shows Abigail Tordoff as Wilson (brand only) from her own channel", () => {
    const a = gb.women.find((p) => p.player === "Abigail Tordoff")!;
    expect(a.racketBrand).toBe("Wilson");
    expect(a.racketModel).toBeNull();
    expect(a.confidence).toBe("medium");
    expect(a.sourceUrl).toContain("youtube.com");
  });
  it("displays only players with a known brand, keeps all 20 in the data, and keeps GB rank numbers", () => {
    for (const [cat, list] of [["men", gb.men], ["women", gb.women]] as const) {
      const shown = shownPlayers(list);
      expect(shown.length).toBe(list.filter((p) => p.racketBrand).length);
      expect(shown.every((p) => p.racketBrand)).toBe(true);
      expect(shown.map((p) => p.rank)).toEqual([...shown.map((p) => p.rank)].sort((a, b) => a - b));
      expect(shown.length).toBeLessThan(list.length);
      expect(rankTag(cat, shown[0].rank)).toBe(`${cat === "men" ? "M" : "W"}${shown[0].rank}`);
    }
    expect(all.length).toBe(20);
  });

  it("brings a player in automatically once a brand is filled, and drops them without one", () => {
    const blank = gb.men.find((p) => !p.racketBrand)!;
    expect(shownPlayers(gb.men).includes(blank)).toBe(false);
    const filled = { ...blank, racketBrand: "Bullpadel" };
    expect(shownPlayers([...gb.men.filter((p) => p !== blank), filled]).map((p) => p.rank)).toContain(blank.rank);
  });
  it("hides Sam Jones (conflicting HEAD vs Bullpadel evidence) and keeps both sources in his note", () => {
    const sj = gb.men.find((p) => p.player === "Samuel Jones")!;
    expect(sj.racketBrand).toBeNull();
    expect(sj.racketModel).toBeNull();
    expect(sj.confidence).toBe("none");
    expect(sj.note).toContain("samjonespadel.com");
    expect(sj.note).toContain("2v0PZkQon6M");
    expect(shownPlayers(gb.men).map((p) => p.player)).not.toContain("Samuel Jones");
    expect(shownPlayers(gb.men)).toHaveLength(gb.men.filter((p) => p.racketBrand).length);
  });

  it("keeps Nikhil's and Catherine's extra YouTube evidence in the data without displaying it", () => {
    const n = gb.men.find((p) => p.player === "Nikhil Mohindra")!;
    expect(n.racketModel).toBe("Hack 05");
    expect(n.extraEvidence?.[0].url).toContain("BZpqefnApxw");
    const r = gb.women.find((p) => p.player === "Catherine Rose")!;
    expect(r.extraEvidence?.[0].url).toContain("UgiByEpg5jg");
  });
  it("sends the browser only shown players and only displayed fields (no notes, no extra evidence, no hidden names)", () => {
    const d = getGbDisplay();
    const sent = [...d.men, ...d.women];
    expect(d.men).toHaveLength(shownPlayers(gb.men).length);
    expect(d.women).toHaveLength(shownPlayers(gb.women).length);
    const json = JSON.stringify(d);
    for (const p of all.filter((x) => !x.racketBrand)) {
      expect(json, p.player).not.toContain(p.player);
      expect(json, p.player).not.toContain(p.sourceUrl);
    }
    for (const p of sent) {
      expect(Object.keys(p), p.player).not.toContain("note");
      expect(Object.keys(p), p.player).not.toContain("extraEvidence");
    }
    expect(json).not.toContain("Conflict");
    expect(json).not.toContain("BZpqefnApxw");
  });
  it("records the stills-verified leads: Medina Murphy (Bullpadel Vertex), Dollimore (Dunlop), Phillips (adidas, low)", () => {
    const m = gb.men.find((p) => p.player === "Christian Medina Murphy")!;
    expect([m.racketBrand, m.racketModel, m.confidence]).toEqual(["Bullpadel", "Vertex", "medium"]);
    expect(m.catalogueId).toBeNull();
    expect(m.sourceUrl).toContain("-HFnBB0K0Go");
    const c = gb.men.find((p) => p.player === "Cameron Dollimore")!;
    expect([c.racketBrand, c.racketModel, c.confidence]).toEqual(["Dunlop", null, "medium"]);
    expect(c.sourceUrl).toContain("xISvDYU3E-Y");
    const l = gb.women.find((p) => p.player === "Lisa Rachel Phillips")!;
    expect([l.racketBrand, l.racketModel]).toEqual(["adidas", null]);
    expect(l.sourceUrl).toContain("JWzUgJcS16A");
    expect(l.extraEvidence?.[0].claim).toMatch(/Babolat/);
    const q = gb.women.find((p) => p.player === "Rosie Quirk")!;
    expect(q.racketBrand).toBeNull();
    expect(q.note).toContain("VnrkYHVtxnw");
  });
});
