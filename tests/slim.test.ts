import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeProfile, encodeProfile, rankAll, recommend, type Profile } from "../engine/engine";
import type { Racket } from "../engine/types";
import { toSlimRacket } from "../app/src/lib/catalogue";
import { toCompareEntry } from "../app/src/lib/compareEntry";
import {
  cataloguePhoto,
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
    const { slimItems } = quizCatalogue(profile, slim);
    const ranked = rankAll(rackets, profile);
    expect(countMatchingSlim(slimItems, profile)).toBe(ranked.length);

    // Count-only rows retain catalogue order, without carrying all model IDs.
    expect(slimItems).toHaveLength(slim.length);
    const ids = new Set(slim.filter((_, i) => !isExcludedSlim(slimItems[i], profile)).map((r) => r.id));
    expect(ids).toEqual(new Set(ranked.map((r) => r.racket.id)));

    // Preserve the liked frame as a reference for scoring even though it cannot be a pick.
    const kept = rackets.filter((r) => ids.has(r.id) || r.id === profile.likedId);
    expect(recommend(kept, profile).picks).toEqual(recommend(rackets, profile).picks);
  });

  it("preserves fuzzy search order and stock tie-breaks in both pickers and like", () => {
    const like = quizCatalogue({ path: "like" }, slim);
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
  const count = { audience, touch, anyGbp, bestPriceGbp };
  const picker = { id, brand, model, year, bestPriceGbp, ukInStock, photo: sources };

  it("only includes picker data on searchable routes", () => {
    const unknown = { ...item, shape: null, level: null, balance: null };
    const exclusions = { shape: "diamond", balance: "high", level: "pro" } as const;
    for (const path of ["first", "upgrade"] as const) {
      const { slimItems } = quizCatalogue({ path }, [unknown, { ...item, ...exclusions }]);
      expect(slimItems).toEqual([count, { ...count, ...exclusions }]);
    }
    expect(quizCatalogue({ path: "like" }, [item]).slimItems).toEqual([{ ...count, shape, balance, level, ...picker }]);
    expect(toPickerRacket(item)).toEqual(picker);
  });

  it("only sends the preselected ID to a count-only quiz", () => {
    const { slimItems } = quizCatalogue({ path: "first", likedId }, slim);
    expect(slimItems.filter((r) => "id" in r).map((r) => r.id)).toEqual([likedId]);
  });

  it("retains catalogue filter, sort and display fields and just the three visible scores", () => {
    const { weightMin, weightMax, weightMid, face, core, surface, documentedSpecs, hasConflict, feel } = item;
    expect(toCatalogueRacket(item)).toEqual({
      ...picker, audience, balance, level, shape, touch, weightMin, weightMax, weightMid,
      face, core, surface, documentedSpecs, hasConflict,
      feel: { power: feel.power, control: feel.control, comfort: feel.comfort },
    });
  });

  it("shortens only exact photo pairs and restores the original sources", () => {
    const pair = { src400: `/racket-images/${id}-400.webp`, src800: `/racket-images/${id}-800.webp`, cutout: true };
    for (const original of [
      pair, null, sources, { ...pair, cutout: false },
      { ...pair, src800: pair.src400 }, { ...pair, src400: "/override.webp" },
    ]) {
      const row = toCatalogueRacket({ ...item, photo: original });
      expect(row.photo).toEqual(original === pair ? "standard-cutout" : original);
      expect(cataloguePhoto(row)).toEqual(original);
    }
  });

  it("keeps only the tray identity and original photo sources, including legacy entries", () => {
    const legacy = { ...item, photo };
    expect(toCompareEntry(legacy)).toEqual({ id, brand, model, year, photo: sources });
    expect(toCompareEntry(slim[0])).toEqual({ id, brand, model, year, photo: null });
  });
});
