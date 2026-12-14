import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeProfile, encodeProfile, rankAll, recommend, type Profile } from "../engine/engine";
import type { Racket } from "../engine/types";
import { toSlimRacket } from "../app/src/lib/catalogue";
import { toCompareEntry } from "../app/src/lib/compareEntry";
import {
  countMatchingSlim,
  fuzzySearchSlim,
  isExcludedSlim,
  quizCatalogue,
  toCatalogueRacket,
  toPickerRacket,
} from "../app/src/lib/slim";

const file = existsSync("data/catalogue/rackets.json") ? "data/catalogue/rackets.json" : "data/catalogue/rackets.sample.json";
const rackets: Racket[] = JSON.parse(readFileSync(file, "utf8")).rackets;
const slim = rackets.map((r) => toSlimRacket(r));
const likedId = rankAll(rackets, { path: "first" })[0].racket.id;
const profiles: Profile[] = [
  { path: "first" },
  { path: "first", budgetMax: 150, arm: "sometimes", weightPref: "light" },
  { path: "first", audience: "junior", ukStockOnly: false, budgetMax: 90 },
  { path: "upgrade", level: "beginner", likedId },
  { path: "upgrade", audience: "women", arm: "often", budgetMax: 180 },
  { path: "upgrade", level: "advanced", audience: "any", spin: true, ukStockOnly: false },
  { path: "upgrade", frequency: "often", budgetMax: 1 },
  { path: "like", likedId, keep: ["bite"], change: ["softer", "cheaper"] },
  { path: "like", likedId: "missing", ukStockOnly: false, budgetMax: 220, arm: "often" },
];

describe("projected quiz data", () => {
  it.each(profiles)("matches the engine for %j", (answers) => {
    const profile = decodeProfile(encodeProfile(answers));
    const { slimItems } = quizCatalogue(profile.path, slim);
    const ranked = rankAll(rackets, profile);
    expect(countMatchingSlim(slimItems, profile)).toBe(ranked.length);

    const ids = new Set(slimItems.filter((r) => !isExcludedSlim(r, profile)).map((r) => r.id));
    expect(ids).toEqual(new Set(ranked.map((r) => r.racket.id)));

    // Preserve the liked frame as a reference for scoring even though it cannot be a pick.
    const kept = rackets.filter((r) => ids.has(r.id) || r.id === profile.likedId);
    expect(recommend(kept, profile).picks).toEqual(recommend(rackets, profile).picks);
  });

  it("preserves fuzzy search order and stock tie-breaks in both pickers and like", () => {
    const like = quizCatalogue("like", slim);
    if (like.path !== "like") throw new Error("Missing like search data");
    const picker = slim.map(toPickerRacket);
    for (const query of ["", "NOX", "át10", "oxdog 2026", "vtx", "no matches here"]) {
      const expected = fuzzySearchSlim(slim, query, 12).map((r) => r.id);
      expect(fuzzySearchSlim(picker, query, 12).map((r) => r.id)).toEqual(expected);
      expect(fuzzySearchSlim(like.slimItems, query, 12).map((r) => r.id)).toEqual(expected);
    }
  });
});

describe("client catalogue fields", () => {
  const sources = { src400: "/custom.webp", src800: "/custom.webp", cutout: false };
  const photo = { ...sources, credit: "Image: Example", page: "https://example.test/" };
  const item = toSlimRacket(rackets[0], photo);
  const { id, brand, model, year, audience, balance, level, shape, touch, anyGbp, bestPriceGbp, ukInStock } = item;
  const count = { id, audience, balance, level, shape, touch, anyGbp, bestPriceGbp };
  const picker = { id, brand, model, year, bestPriceGbp, ukInStock, photo: sources };

  it("only includes picker data on searchable routes", () => {
    expect(quizCatalogue("first", [item]).slimItems).toEqual([count]);
    expect(quizCatalogue("upgrade", [item]).slimItems).toEqual([count]);
    expect(quizCatalogue("like", [item]).slimItems).toEqual([{ ...count, ...picker }]);
    expect(toPickerRacket(item)).toEqual(picker);
  });

  it("retains catalogue filter, sort and display fields and just the three visible scores", () => {
    const { weightMin, weightMax, weightMid, face, core, surface, documentedSpecs, hasConflict, feel } = item;
    expect(toCatalogueRacket(item)).toEqual({
      ...picker, audience, balance, level, shape, touch, weightMin, weightMax, weightMid,
      face, core, surface, documentedSpecs, hasConflict,
      feel: { power: feel.power, control: feel.control, comfort: feel.comfort },
    });
  });

  it("keeps only the tray identity and original photo sources, including legacy entries", () => {
    const legacy = { ...item, photo };
    expect(toCompareEntry(legacy)).toEqual({ id, brand, model, year, photo: sources });
    expect(toCompareEntry(slim[0])).toEqual({ id, brand, model, year, photo: null });
  });
});
