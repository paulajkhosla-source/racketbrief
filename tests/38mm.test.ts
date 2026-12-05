import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { specCells, shouldPlayIntro, INTRO_MS } from "../app/src/app/38mm/_lib/specs";
import type { Racket } from "../engine/types";

const rackets = (JSON.parse(readFileSync("data/catalogue/rackets.json", "utf8")) as { rackets: Racket[] }).rackets;

describe("/38mm preview", () => {
  it("keeps unknown specs blank, never guessed", () => {
    const base = rackets[0];
    const blank = { value: null } as never;
    const r = {
      ...base,
      specs: { ...base.specs, shape: blank, balance: blank, weightMin: blank, weightMax: blank, thicknessMm: blank, face: blank, surface: blank },
    } as Racket;
    expect(specCells(r).map((c) => c.value)).toEqual([null, null, null, null, null, null]);
  });

  it("shows only values that exist in the catalogue", () => {
    for (const r of rackets.slice(0, 50)) {
      const cells = specCells(r);
      const thick = cells.find((c) => c.key === "thickness")!;
      expect(thick.value == null).toBe(r.specs.thicknessMm.value == null);
      const weight = cells.find((c) => c.key === "weight")!;
      expect(weight.value == null).toBe(r.specs.weightMin.value == null && r.specs.weightMax.value == null);
    }
  });

  it("plays the intro once and never under reduced motion", () => {
    expect(shouldPlayIntro({ seen: false, reducedMotion: false })).toBe(true);
    expect(shouldPlayIntro({ seen: true, reducedMotion: false })).toBe(false);
    expect(shouldPlayIntro({ seen: false, reducedMotion: true })).toBe(false);
    expect(INTRO_MS).toBeLessThanOrEqual(5000);
  });

  it("is noindex,nofollow and kept out of the sitemap and nav", () => {
    const page = readFileSync("app/src/app/38mm/page.tsx", "utf8");
    expect(page).toMatch(/index:\s*false/);
    expect(page).toMatch(/follow:\s*false/);
    expect(readFileSync("app/src/app/sitemap.ts", "utf8")).not.toMatch(/38mm/i);
    expect(readFileSync("app/src/components/SiteHeader.tsx", "utf8")).not.toMatch(/38mm/i);
  });
});
