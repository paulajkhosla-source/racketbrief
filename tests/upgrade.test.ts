import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import type { Racket, Shape, BalanceBand, CoreType, FaceMaterial } from "../engine/types";
import { upgradeCheck, stiffnessOf, CORE_KEYS, upgradeSlug } from "../engine/upgrade";
import { buildUpgradePairs, parseUpgradeSlug, MAX_UPGRADE_PAIRS, MIN_INDEXED_KNOWN } from "../app/src/lib/upgradePairs";

const src = <T>(value: T | null) => ({ value, source: value == null ? null : "test", url: null, checked: null, confidence: value == null ? null : ("published" as const) });

interface Opts {
  id: string; brand?: string; model?: string; year?: number | null;
  shape?: Shape; balance?: BalanceBand; wMin?: number; wMax?: number;
  core?: CoreType; face?: FaceMaterial; price?: number; audience?: Racket["audience"];
}
function mk(o: Opts): Racket {
  return {
    id: o.id, brand: o.brand ?? "Test", model: o.model ?? o.id, year: o.year === undefined ? 2025 : o.year, audience: o.audience ?? "unisex",
    titleSeen: [], imageUrl: null,
    specs: {
      shape: src(o.shape ?? null), balance: src(o.balance ?? null), weightMin: src(o.wMin ?? null), weightMax: src(o.wMax ?? null),
      face: src(o.face ?? null), carbonK: src(null), core: src(o.core ?? null), surface: src("rough_3d"), level: src(null),
      thicknessMm: src(null), statedFeel: src(null), adjustableWeight: src(null),
    },
    prices: o.price == null ? [] : [{ retailer: "Shop", retailerId: "shop", priceGbp: o.price, priceRaw: o.price, currency: "GBP", inStock: true, url: "https://example.test", checked: "2026-12-01", shipsFrom: "UK" }],
    sources: ["test"],
  };
}
const full = (id: string, o: Partial<Opts> = {}) => mk({ id, shape: "teardrop", balance: "medium", wMin: 360, wMax: 370, core: "eva_medium", face: "carbon", price: 150, ...o });
const row = (v: ReturnType<typeof upgradeCheck>, k: string) => v.rows.find((r) => r.key === k)!;

describe("upgradeCheck: full data", () => {
  const y = full("y");
  const x = full("x", { shape: "diamond", balance: "high", wMin: 375, wMax: 385, core: "eva_firm", price: 260 });
  const v = upgradeCheck(y, x);

  it("is a full verdict when all six core dimensions are published for both", () => {
    expect(v.completeness).toBe("full");
    expect(v.unknown).toEqual([]);
    expect(v.knownCore).toBe(CORE_KEYS.length);
    expect(v.limitedNote).toBeNull();
  });
  it("describes the change in plain English: more powerful, head-heavy, firmer, heavier", () => {
    expect(v.headline).toMatch(/noticeably/);
    expect(v.headline).toMatch(/more powerful/);
    expect(v.headline).toMatch(/more head-heavy/);
    expect(v.headline).toMatch(/firmer/);
    expect(v.headline).toMatch(/heavier/);
    expect(v.headline).toMatch(/harder to control/);
  });
  it("reads every row from the published specs", () => {
    expect(row(v, "balance")).toMatchObject({ y: "Medium (even)", x: "High (head-heavy)", direction: "up", size: 2, known: true });
    expect(row(v, "weight")).toMatchObject({ y: "360-370g", x: "375-385g", direction: "up", size: 2 });
    expect(row(v, "stiffness")).toMatchObject({ y: "Medium", x: "Firm", direction: "up" });
    expect(row(v, "sweetSpot")).toMatchObject({ direction: "down", size: 1 });
    expect(row(v, "power").direction).toBe("up");
    expect(row(v, "control").direction).toBe("down");
    expect(row(v, "price")).toMatchObject({ y: "£150", x: "£260", direction: "up", size: 2 });
  });
  it("warns about the arm when X is firmer and more head-heavy", () => {
    expect(v.armNote).toMatch(/bigger change than it looks if you have elbow or shoulder trouble/);
    expect(v.armNote).toMatch(/firmer, more head-heavy and heavier/);
  });
  it("is the same verdict every time", () => {
    expect(upgradeCheck(y, x)).toEqual(v);
  });
  it("mirrors when swapped: less powerful, softer, lighter, cheaper, and eases the arm", () => {
    const r = upgradeCheck(x, y);
    expect(r.headline).toMatch(/less powerful/);
    expect(r.headline).toMatch(/softer/);
    expect(r.headline).toMatch(/lighter/);
    expect(r.armNote).toMatch(/no harder on the arm/);
    expect(row(r, "price").direction).toBe("down");
  });
});

describe("upgradeCheck: unknown specs are never guessed", () => {
  it("shows Unknown and calls the verdict limited when balance is missing on one side", () => {
    const v = upgradeCheck(full("y"), full("x", { balance: undefined }));
    expect(row(v, "balance")).toMatchObject({ x: "Unknown", known: false, direction: "unknown" });
    expect(row(v, "balance").text).toMatch(/not published for/);
    expect(v.completeness).toBe("limited");
    expect(v.unknown.map((u) => u.key)).toContain("balance");
    expect(v.limitedNote).toMatch(/Verdict limited/);
    expect(v.limitedNote).toMatch(/balance/);
    expect(v.limitedNote).toMatch(/nothing here is guessed/);
  });
  it("does not score power or control without shape and balance, so no neutral guess leaks into the verdict", () => {
    const v = upgradeCheck(full("y"), full("x", { balance: undefined }));
    expect(row(v, "power")).toMatchObject({ known: false, x: "Unknown", direction: "unknown" });
    expect(row(v, "control")).toMatchObject({ known: false, x: "Unknown" });
    expect(v.headline).not.toMatch(/powerful|control/);
  });
  it("does not read stiffness from a core whose hardness is not stated", () => {
    expect(stiffnessOf(full("a", { core: "eva" }))).toBeNull();
    expect(stiffnessOf(full("a", { core: "foam" }))).toBeNull();
    expect(stiffnessOf(full("a", { core: undefined }))).toBeNull();
    expect(stiffnessOf(full("a", { core: "eva_firm" }))).toBe("firm");
    const v = upgradeCheck(full("y"), full("x", { core: "eva" }));
    expect(row(v, "stiffness")).toMatchObject({ x: "Unknown", known: false });
  });
  it("says weight is unknown and keeps it out of the verdict", () => {
    const v = upgradeCheck(full("y", { wMin: undefined, wMax: undefined }), full("x", { wMin: 380, wMax: 380 }));
    expect(row(v, "weight")).toMatchObject({ y: "Unknown", x: "380g", known: false });
    expect(v.headline).not.toMatch(/heavier|lighter/);
    expect(v.unknown.map((u) => u.key)).toContain("weight");
  });
  it("handles a one-sided weight (min only) as that single number", () => {
    const v = upgradeCheck(full("y", { wMin: 365, wMax: undefined }), full("x", { wMin: 365, wMax: undefined }));
    expect(row(v, "weight")).toMatchObject({ y: "365g", x: "365g", direction: "same" });
  });
  it("treats a hybrid shape as unknown for sweet spot unless both are hybrid", () => {
    const v = upgradeCheck(full("y", { shape: "hybrid" }), full("x", { shape: "round" }));
    expect(row(v, "sweetSpot")).toMatchObject({ known: false });
    expect(row(v, "sweetSpot").text).toMatch(/Hybrid shapes vary/);
    const both = upgradeCheck(full("y", { shape: "hybrid" }), full("x", { shape: "hybrid" }));
    expect(row(both, "sweetSpot")).toMatchObject({ known: true, direction: "same" });
  });
  it("gives no verdict when fewer than two core specs can be compared", () => {
    const bare = (id: string) => mk({ id, shape: "round" });
    const v = upgradeCheck(bare("y"), bare("x"));
    expect(v.knownCore).toBeLessThan(2);
    expect(v.completeness).toBe("minimal");
    expect(v.headline).toMatch(/Not enough is published/);
    expect(v.limitedNote).toMatch(/not enough to give a view/);
  });
  it("still gives a limited verdict from what is known (two core specs)", () => {
    const v = upgradeCheck(mk({ id: "y", wMin: 360, wMax: 360, shape: "round" }), mk({ id: "x", wMin: 380, wMax: 380, shape: "diamond" }));
    expect(v.completeness).toBe("limited");
    expect(v.headline).toMatch(/heavier/);
    expect(v.headline).toMatch(/less forgiving on mishits/);
    expect(v.limitedNote).toMatch(/Verdict limited/);
  });
  it("shows Unknown for price when a racket is not in UK stock, and keeps price out of the completeness count", () => {
    const v = upgradeCheck(full("y", { price: undefined }), full("x"));
    expect(row(v, "price")).toMatchObject({ y: expect.stringMatching(/^Unknown/), known: false });
    expect(v.completeness).toBe("full");
    expect(v.details.join(" ")).not.toMatch(/£/);
  });
  it("marks power as a rougher estimate when face or core is missing, and ignores a half-point shift", () => {
    const y = mk({ id: "y", shape: "teardrop", balance: "medium", wMin: 365, wMax: 365 });
    const x = mk({ id: "x", shape: "teardrop", balance: "mid_high", wMin: 365, wMax: 365 });
    const v = upgradeCheck(y, x);
    expect(row(v, "power").partial).toBe(true);
    expect(row(v, "power").size).toBe(0);
    expect(row(v, "power").text).toMatch(/some specs are missing/);
  });
  it("only gives an arm note when it can see the specs behind it, and says what it can't see", () => {
    const v = upgradeCheck(full("y", { balance: undefined }), full("x", { balance: "high", core: "eva_firm" }));
    expect(v.armNote).toMatch(/can't see balance/);
    const none = upgradeCheck(mk({ id: "y", shape: "round" }), mk({ id: "x", shape: "round" }));
    expect(none.armNote).toMatch(/can't judge the arm load/);
  });
});

describe("upgradeCheck: other cases", () => {
  it("refuses to compare a racket with itself", () => {
    const r = full("same");
    const v = upgradeCheck(r, r);
    expect(v.same).toBe(true);
    expect(v.headline).toMatch(/same racket/);
    expect(v.armNote).toBeNull();
  });
  it("says similar rackets look similar", () => {
    const v = upgradeCheck(full("y"), full("x", { price: 152 }));
    expect(v.headline).toMatch(/very similar/);
    expect(row(v, "price").direction).toBe("same");
  });
  it("flags model-year versions of the same model without claiming a difference", () => {
    const v = upgradeCheck(full("a-2024", { brand: "Nox", model: "AT10", year: 2024 }), full("a-2025", { brand: "Nox", model: "AT10", year: 2025 }));
    expect(v.details.join(" ")).toMatch(/2024 and 2025 versions of the same model/);
    expect(v.headline).toMatch(/very similar/);
  });
  it("gives a one-band balance change a 'slightly' and no big arm warning on its own", () => {
    const v = upgradeCheck(full("y"), full("x", { balance: "mid_high" }));
    expect(row(v, "balance")).toMatchObject({ direction: "up", size: 1 });
    expect(v.armNote).toMatch(/If you have elbow trouble/);
    expect(v.armNote).not.toMatch(/bigger change than it looks/);
  });
  it("builds directional slugs", () => {
    expect(upgradeSlug("a", "b")).toBe("a-vs-b");
    expect(upgradeSlug("b", "a")).not.toBe(upgradeSlug("a", "b"));
  });
});

describe("upgrade slugs and the sitemap pair set", () => {
  const file = existsSync("data/catalogue/rackets.json") ? "data/catalogue/rackets.json" : "data/catalogue/rackets.sample.json";
  const all = (JSON.parse(readFileSync(file, "utf8")) as { rackets: Racket[] }).rackets;
  const pairs = buildUpgradePairs(all);
  const ids = new Set(all.map((r) => r.id));

  it("lists the Oxdog 2026 to 2027 successor exactly when both IDs exist", () => {
    const slug = "oxdog-ultimate-pro-light-2026-vs-oxdog-ultimate-pro-light-2027";
    const [y, x] = slug.split("-vs-");
    expect(pairs.filter((p) => p.slug === slug)).toMatchObject(ids.has(y) && ids.has(x) ? [
      { kind: "successor", y: { id: y, year: 2026 }, x: { id: x, year: 2027 } },
    ] : []);
    expect(pairs.some((p) => p.slug === `${x}-vs-${y}`)).toBe(false);
  });

  it("parses y-vs-x and rejects malformed slugs", () => {
    expect(parseUpgradeSlug("a-vs-b")).toEqual(["a", "b"]);
    expect(parseUpgradeSlug("a-vs-")).toBeNull();
    expect(parseUpgradeSlug("-vs-b")).toBeNull();
    expect(parseUpgradeSlug("nothing")).toBeNull();
    expect(parseUpgradeSlug("a-vs-b-vs-c")).toBeNull();
  });
  it("no racket id contains -vs-, so slugs are unambiguous", () => {
    expect(all.filter((r) => r.id.includes("-vs-"))).toEqual([]);
  });
  it("lists a limited, sensible, de-duplicated set, capped", () => {
    expect(pairs.length).toBeGreaterThan(20);
    expect(pairs.length).toBeLessThanOrEqual(MAX_UPGRADE_PAIRS);
    expect(new Set(pairs.map((p) => p.slug)).size).toBe(pairs.length);
    expect(new Set(pairs.map((p) => [p.y.id, p.x.id].sort().join("|"))).size).toBe(pairs.length); // never both directions
    for (const p of pairs) {
      expect(ids.has(p.y.id) && ids.has(p.x.id)).toBe(true);
      expect(p.y.id).not.toBe(p.x.id);
      expect(parseUpgradeSlug(p.slug)).toEqual([p.y.id, p.x.id]);
    }
  });
  it("only lists pairs with enough published specs, never junior frames", () => {
    for (const p of pairs) {
      expect(upgradeCheck(p.y, p.x).knownCore).toBeGreaterThanOrEqual(MIN_INDEXED_KNOWN);
      expect(p.y.audience).not.toBe("junior");
      expect(p.x.audience).not.toBe("junior");
    }
  });
  it("successors go from the older model year to the newer", () => {
    const s = pairs.filter((p) => p.kind === "successor");
    expect(s.length).toBeGreaterThan(0);
    for (const p of s) {
      expect(p.y.brand).toBe(p.x.brand);
      expect(p.y.model.toLowerCase()).toBe(p.x.model.toLowerCase());
      expect(p.y.year!).toBeLessThan(p.x.year!);
    }
  });
  it("is deterministic", () => {
    expect(buildUpgradePairs(all).map((p) => p.slug)).toEqual(pairs.map((p) => p.slug));
  });
});
