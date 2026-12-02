import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { feel, touchOf } from "../engine/feel";
import { recommend, encodeProfile, decodeProfile, type Profile } from "../engine/engine";
import type { Racket } from "../engine/types";

const file = existsSync("data/catalogue/rackets.json") ? "data/catalogue/rackets.json" : "data/catalogue/rackets.sample.json";
const all: Racket[] = JSON.parse(readFileSync(file, "utf8")).rackets;
const flows: Profile[] = [
  { path: "first", level: "beginner", budgetMax: 100, arm: "none" },
  { path: "first", budgetMax: 60 },
  { path: "upgrade", level: "intermediate", priority: "control", arm: "often", budgetMax: 200 },
  { path: "upgrade", level: "advanced", priority: "power", side: "left", spin: true, budgetMax: 300 },
  { path: "upgrade", level: "intermediate", priority: "allround", audience: "women", budgetMax: 180 },
  { path: "upgrade", audience: "junior", budgetMax: 90 },
];

describe("engine invariants on the full catalogue", () => {
  it("is deterministic", () => {
    for (const p of flows) expect(recommend(all, p).picks.map((x) => x.racket.id)).toEqual(recommend(all, p).picks.map((x) => x.racket.id));
  });
  it("returns at most 5, max 2 per brand, each with a reason and a trade-off", () => {
    for (const p of flows) {
      const r = recommend(all, p);
      expect(r.picks.length).toBeGreaterThan(0);
      expect(r.picks.length).toBeLessThanOrEqual(5);
      const byBrand: Record<string, number> = {};
      for (const x of r.picks) { byBrand[x.racket.brand] = (byBrand[x.racket.brand] ?? 0) + 1; expect(x.reasons.length).toBeGreaterThan(0); expect(x.tradeoffs.length).toBeGreaterThan(0); }
      expect(Math.max(...Object.values(byBrand))).toBeLessThanOrEqual(2);
    }
  });
  it("respects budget and UK stock", () => {
    for (const p of flows) for (const x of recommend(all, p).picks) {
      expect(x.bestPrice?.inStock).toBe(true);
      expect(x.bestPrice!.priceGbp!).toBeLessThanOrEqual(p.budgetMax!);
    }
  });
  it("never gives a beginner a diamond or a pro frame", () => {
    for (const x of recommend(all, flows[0]).picks) { expect(x.racket.specs.shape.value).not.toBe("diamond"); expect(x.racket.specs.level.value).not.toBe("pro"); }
  });
  it("sore arm (often): no firm or unknown touch, no high balance", () => {
    for (const x of recommend(all, flows[2]).picks) { expect(["soft", "medium"]).toContain(x.feel.touch); expect(x.racket.specs.balance.value).not.toBe("high"); }
  });
  it("audience filters: women's and junior only when asked", () => {
    expect(recommend(all, flows[4]).picks.every((x) => x.racket.audience === "women")).toBe(true);
    expect(recommend(all, flows[5]).picks.every((x) => x.racket.audience === "junior")).toBe(true);
    expect(recommend(all, flows[3]).picks.every((x) => x.racket.audience === "unisex")).toBe(true);
  });
  it("share links round-trip", () => {
    for (const p of [...flows, { path: "like", likedId: all[0].id, keep: ["bite"], change: ["lighter", "cheaper"] } as Profile]) {
      const back = decodeProfile(encodeProfile(p));
      expect(recommend(all, back).picks.map((x) => x.racket.id)).toEqual(recommend(all, p).picks.map((x) => x.racket.id));
    }
  });
});

describe("feel model rules", () => {
  const mk = (s: Partial<Record<string, any>>): Racket => ({ id: "t", brand: "T", model: "T", year: 2026, audience: "unisex", titleSeen: [], imageUrl: null, prices: [], sources: [],
    specs: Object.fromEntries(["shape", "balance", "weightMin", "weightMax", "face", "carbonK", "core", "surface", "level", "thicknessMm", "statedFeel", "adjustableWeight"].map((k) => [k, { value: s[k] ?? null, source: null, url: null, checked: null, confidence: null }])) as any });
  it("diamond + high balance = more power, less control than round + low", () => {
    const d = feel(mk({ shape: "diamond", balance: "high" })), r = feel(mk({ shape: "round", balance: "low" }));
    expect(d.power).toBeGreaterThan(r.power); expect(d.control).toBeLessThan(r.control);
  });
  it("soft foam + fibreglass reads soft; firm EVA + carbon reads firm; unknown core = unknown touch", () => {
    expect(touchOf(mk({ core: "foam_soft", face: "fibreglass" }))).toBe("soft");
    expect(touchOf(mk({ core: "eva_firm", face: "carbon" }))).toBe("firm");
    expect(touchOf(mk({ face: "carbon" }))).toBeNull();
  });
  it("unstated EVA hardness lowers confidence and says so", () => {
    const a = feel(mk({ shape: "round", balance: "low", face: "carbon", core: "eva", surface: "smooth", weightMin: 350, weightMax: 360 }));
    const b = feel(mk({ shape: "round", balance: "low", face: "carbon", core: "eva_soft", surface: "smooth", weightMin: 350, weightMax: 360 }));
    expect(["low", "medium", "high"].indexOf(a.confidence)).toBeLessThan(["low", "medium", "high"].indexOf(b.confidence));
    expect(a.notes.join(" ")).toMatch(/hardness isn't published/);
  });
  it("carbon K count never changes stiffness/touch", () => {
    expect(touchOf(mk({ core: "eva_medium", face: "carbon", carbonK: 3 }))).toBe(touchOf(mk({ core: "eva_medium", face: "carbon", carbonK: 24 })));
  });
});
