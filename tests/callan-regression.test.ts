// Callan's coach shortlist (Dec 2026) as a regression test for the feel model + engine.
// The engine is not expected to reproduce a coach's list exactly; it must (1) read the anchor's feel the way the coach
// described it, (2) rank the coach's alternatives near the top, and (3) move in the direction asked for.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { feel } from "../engine/feel";
import { recommend, rankAll, familyKey } from "../engine/engine";
import type { Racket } from "../engine/types";

const file = "data/catalogue/rackets.json";
const all: Racket[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).rackets : [];
const ANCHOR = "nox-at10-genius-18k-alum-2026";
const CALLAN_ALTS = ["head-speed-pro-2027", "bullpadel-vertex-05-hybrid-2027", "nox-ea10-ventus-hybrid-12k-xtrem-2026",
  "bullpadel-hack-05-hybrid-2027", "nox-at10-genius-attack-18k-alum-2026", "starvie-raptor-2027", "dunlop-fx-hybrid-2026"]; // Kuikma Hybrid Pro: Decathlon, not in catalogue
const anchor = all.find((r) => r.id === ANCHOR)!;
const base = { path: "like" as const, likedId: ANCHOR, keep: ["connection", "bite"] as any };

describe("Callan AT10 regression", () => {
  it("catalogue contains the anchor and most of the shortlist", () => {
    expect(anchor).toBeTruthy();
    const found = CALLAN_ALTS.filter((id) => all.some((r) => r.id === id));
    expect(found.length).toBeGreaterThanOrEqual(6);
  });

  it("reads the anchor the way the coach described it (teardrop/hybrid, 18K, medium touch, all-round)", () => {
    const f = feel(anchor);
    expect(["teardrop", "hybrid"]).toContain(anchor.specs.shape.value);
    expect(anchor.specs.carbonK.value).toBe(18);
    expect(f.touch).toBe("medium");
    expect(f.control).toBeGreaterThanOrEqual(3.5);
    expect(f.power).toBeGreaterThanOrEqual(3);
    expect(f.power).toBeLessThanOrEqual(4);
  });

  it("ranks the coach's alternatives near the top of ~600 eligible rackets", () => {
    const ranked = rankAll(all, base);
    const ranks = CALLAN_ALTS.map((id) => ranked.findIndex((x) => x.racket.id === id) + 1).filter((n) => n > 0);
    const top10pct = Math.ceil(ranked.length * 0.1);
    const inTop = ranks.filter((n) => n <= top10pct).length;
    console.log(`eligible ${ranked.length}; Callan ranks ${JSON.stringify(Object.fromEntries(CALLAN_ALTS.map((id) => [id, ranked.findIndex((x) => x.racket.id === id) + 1])))}; top-10% cutoff ${top10pct}`);
    expect(inTop).toBeGreaterThanOrEqual(4);
  });

  it("near neighbours keep connection and bite (medium/firm touch, carbon face, rough surface)", () => {
    const r = recommend(all, base);
    expect(r.picks.length).toBe(5);
    for (const p of r.picks) {
      expect(["medium", "firm"]).toContain(p.feel.touch);
      expect(["carbon", "aluminised_carbon"]).toContain(p.racket.specs.face.value);
      expect(["rough_3d", "rough_sand"]).toContain(p.racket.specs.surface.value);
    }
    // closeness: every main pick is within half a point per axis of the anchor on average
    const a = feel(anchor); const ax = ["power", "control", "manoeuvrability", "comfort", "grip"] as const;
    for (const p of r.picks) expect(ax.reduce((s, k) => s + Math.abs(p.feel[k] - a[k]), 0) / ax.length).toBeLessThanOrEqual(0.5);
    // and at least two of the coach's picks sit in the engine's top 20
    const top20 = rankAll(all, base).slice(0, 20).map((x) => x.racket.id);
    expect(CALLAN_ALTS.filter((id) => top20.includes(id)).length).toBeGreaterThanOrEqual(2);
  });

  it("'more power' moves every new pick toward power and lifts the AT10 Attack", () => {
    const plain = rankAll(all, base).findIndex((x) => x.racket.id === "nox-at10-genius-attack-18k-alum-2026");
    const more = rankAll(all, { ...base, change: ["more_power"] }).findIndex((x) => x.racket.id === "nox-at10-genius-attack-18k-alum-2026");
    expect(more).toBeLessThan(plain);
    const r = recommend(all, { ...base, change: ["more_power"] });
    for (const p of r.picks.filter((p) => p.role !== "cheaper_twin")) expect(p.feel.power).toBeGreaterThan(feel(anchor).power);
  });

  it("'softer' only returns rackets softer than the anchor", () => {
    const r = recommend(all, { ...base, keep: ["connection"], change: ["softer"] });
    const a = feel(anchor);
    for (const p of r.picks.filter((p) => p.role !== "cheaper_twin")) expect(p.feel.comfort > a.comfort || p.feel.touch === "soft").toBe(true);
  });

  it("offers an older/cheaper version of the same racket as the cheaper twin, never as a main pick", () => {
    const r = recommend(all, base);
    const mains = r.picks.filter((p) => p.role !== "cheaper_twin");
    expect(mains.every((p) => familyKey(p.racket) !== familyKey(anchor))).toBe(true);
  });
});
