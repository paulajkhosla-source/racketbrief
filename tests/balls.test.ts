import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import type { Ball, BallPrice } from "../engine/balls";
import { bestPerBall, bestPerCan, buildBallGuides, isTemplateShopSpeed, longevityScore, NOT_ENOUGH, ratingTier, sortBalls, speedScore } from "../engine/balls";
import { buildBallProductJsonLd } from "../app/src/lib/jsonld";
import { toBallRow } from "../app/src/lib/ballView";

const file = JSON.parse(readFileSync("data/catalogue/balls.json", "utf8")) as { generatedAt: string; balls: Ball[] };
const balls = file.balls;
const evidence = JSON.parse(readFileSync("data/balls/evidence.json", "utf8")) as { tests: { id: string; matches: Record<string, string>; results: Record<string, { overall: number; courtPaceRate: number }> }[] };
const sources = JSON.parse(readFileSync("pipeline/sources.json", "utf8")) as { id: string; terms_ok: boolean }[];
const TERMS_OK = new Set(sources.filter((s) => s.terms_ok).map((s) => s.id));
const BANNED_HOSTS = /expresspadel|padelhq|starvie|tecnifibre\.com|kombat|babolat\.com|kuikma|decathlon/i;
const GBP_SOURCES = new Set(["pdhsports", "everythingpadel", "padelmarket", "cortapadel", "wilson", "thepadelballco"]);

const empty = { value: null, source: null, url: null, checked: null, confidence: null } as const;
function fixture(over: Partial<Ball> & { specs?: Partial<Ball["specs"]> } = {}): Ball {
  const specs = Object.fromEntries(
    ["type", "pressure", "rebound", "speedCategory", "speedRating", "durabilityRating", "controlRating", "approvals", "felt", "composition", "core", "altitude", "conditions", "ballsPerCan"].map((k) => [k, { ...empty }])
  ) as unknown as Ball["specs"];
  return { id: "x-ball", brand: "X", model: "Ball", year: null, titleSeen: [], imageUrl: null, durabilityClaims: [], lab: [], prices: [], sources: [], ...over, specs: { ...specs, ...(over.specs ?? {}) } };
}
const src = (value: unknown, confidence: "published" | "retailer" = "published", raw = "") => ({ value, source: "s", url: "https://s.test/p", checked: "2026-12-02", confidence, raw }) as never;
function price(p: Partial<BallPrice>): BallPrice {
  return { retailer: "Shop", retailerId: "pdhsports", priceGbp: 10, priceRaw: 10, currency: "GBP", inStock: true, url: "https://s.test/a", checked: "2026-12-02", shipsFrom: "UK", pack: null, cans: 1, ballsPerCan: 3, balls: 3, perCanGbp: 10, perBallGbp: 3.333, ...p };
}

describe("balls data", () => {
  it("has a real catalogue with unique ids and named brands and models", () => {
    expect(balls.length).toBeGreaterThanOrEqual(25);
    expect(new Set(balls.map((b) => b.id)).size).toBe(balls.length);
    for (const b of balls) {
      expect(b.brand.length).toBeGreaterThan(1);
      expect(b.model.length).toBeGreaterThan(1);
      expect(b.id).toMatch(/^[a-z0-9-]+$/);
    }
  });
  it("records source, URL, date and confidence for every known spec, and leaves unknowns blank", () => {
    for (const b of balls) {
      for (const [k, s] of Object.entries(b.specs)) {
        if (s.value == null) {
          expect(s.source, `${b.id}.${k}`).toBeNull();
          continue;
        }
        expect(TERMS_OK.has(s.source!), `${b.id}.${k} source ${s.source}`).toBe(true);
        expect(s.url).toMatch(/^https:\/\//);
        expect(s.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(["published", "retailer"]).toContain(s.confidence);
      }
    }
  });
  it("uses only terms-OK sources, never an excluded shop or brand site, and no affiliate tags", () => {
    for (const b of balls) {
      for (const s of b.sources) expect(TERMS_OK.has(s)).toBe(true);
      const urls = [...b.prices.map((p) => p.url), ...b.durabilityClaims.map((c) => c.url), ...Object.values(b.specs).map((s) => s.url ?? "")].filter(Boolean);
      for (const u of urls) {
        expect(u, b.id).not.toMatch(BANNED_HOSTS);
        expect(u, b.id).not.toMatch(/[?&](utm_|ref=|aff|affiliate|tag=)/i);
      }
    }
  });
  it("works out per-can and per-ball prices only from stated pack sizes, in GBP only", () => {
    for (const b of balls) {
      for (const p of b.prices) {
        if (p.priceGbp == null) {
          expect(GBP_SOURCES.has(p.retailerId)).toBe(false);
          expect(p.perBallGbp).toBeNull();
          continue;
        }
        expect(GBP_SOURCES.has(p.retailerId)).toBe(true);
        if (p.balls) expect(p.perBallGbp).toBeCloseTo(p.priceGbp / p.balls, 2);
        else expect(p.perBallGbp).toBeNull();
        if (p.cans) expect(p.perCanGbp).toBeCloseTo(p.priceGbp / p.cans, 2);
        else expect(p.perCanGbp).toBeNull();
        if (p.cans && p.ballsPerCan && p.balls) expect(p.balls).toBe(p.cans * p.ballsPerCan);
      }
    }
  });
  it("attaches lab results only to the balls the evidence file names, with the published numbers", () => {
    const t = evidence.tests[0];
    const attached = balls.filter((b) => b.lab.length);
    expect(attached.map((b) => b.id).sort()).toEqual(Object.values(t.matches).filter((id) => balls.some((b) => b.id === id)).sort());
    for (const b of attached) {
      const l = b.lab[0];
      expect(t.matches[l.testedAs]).toBe(b.id);
      expect(l.overall).toBe(t.results[l.testedAs].overall);
      expect(l.courtPaceRate).toBe(t.results[l.testedAs].courtPaceRate);
    }
    expect(balls.find((b) => b.id === "head-pro-s-plus")?.lab ?? []).toHaveLength(0); // tested model was Pro S, not Pro S+
  });
  it("emits Product JSON-LD with GBP offers only and no unknown fields", () => {
    for (const b of balls) {
      const ld = buildBallProductJsonLd(b, (p) => `https://example.test${p}`) as Record<string, any>;
      expect(ld["@type"]).toBe("Product");
      expect(ld.url).toBe(`https://example.test/balls/${b.id}`);
      if (ld.offers) {
        expect(ld.offers.priceCurrency).toBe("GBP");
        for (const o of ld.offers.offers) expect(o.price).toBeGreaterThan(0);
      }
      for (const p of (ld.additionalProperty ?? []) as { value: unknown }[]) expect(p.value).not.toBeNull();
    }
  });
});

describe("ball scoring", () => {
  it("says 'Not enough data' when nothing is stated, and never invents a number", () => {
    const b = fixture({ durabilityClaims: [{ text: "Long-lasting!", source: "s", url: "https://s.test", checked: "2026-12-02", confidence: "retailer" }] });
    expect(speedScore(b)).toMatchObject({ value: null, label: NOT_ENOUGH, confidence: null });
    const l = longevityScore(b);
    expect(l).toMatchObject({ value: null, label: NOT_ENOUGH, confidence: null });
    expect(l.basis).toMatch(/1 durability claim/);
  });
  it("prefers an independent lab over the brand, and flags when they disagree", () => {
    const lab = { testId: "t", publisher: "Lab", lab: "IBV", url: "https://lab.test", published: "2023-08-31", accessed: "2026-12-02", testedAs: "X", overall: 7.8, endurance: 7.9, bounceCm: 150, courtPaceRate: 36, slowerAfterPct: -6, softerPct: 19, courtSpeedNew: "slow" as const };
    const b = fixture({ lab: [lab], specs: { speedCategory: src("fast", "published", "Speed"), durabilityRating: src(10) } });
    const s = speedScore(b);
    expect(s).toMatchObject({ value: 1, confidence: "independent" });
    expect(s.note).toMatch(/lab measured slow/);
    expect(longevityScore(b)).toMatchObject({ value: 7.8, confidence: "independent", label: "7.8/10" });
  });
  it("uses the brand's own 1-10 rating next, then brand words, then a shop's own (non-template) wording", () => {
    expect(ratingTier(9)).toBe("fast");
    expect(ratingTier(6)).toBe("medium");
    expect(ratingTier(3)).toBe("slow");
    expect(speedScore(fixture({ specs: { speedRating: src(9), speedCategory: src("slow", "retailer") } }))).toMatchObject({ value: 3, confidence: "brand" });
    expect(speedScore(fixture({ specs: { speedCategory: src("medium", "retailer", "Fast but not too fast, and offering excellent control") } }))).toMatchObject({ value: 2, confidence: "retailer" });
    expect(longevityScore(fixture({ specs: { durabilityRating: src(8) } }))).toMatchObject({ value: 8, confidence: "brand" });
  });
  it("does not score template shop speed labels, and still lists them as a low-confidence shop label", () => {
    for (const raw of ["Fast Padel Ball", "Medium-Speed Padel Ball", "Slow Padel Ball"]) {
      expect(isTemplateShopSpeed(src("fast", "retailer", raw))).toBe(true);
      const s = speedScore(fixture({ specs: { speedCategory: src("fast", "retailer", raw) } }));
      expect(s).toMatchObject({ value: null, label: NOT_ENOUGH, confidence: null });
      expect(s.basis).toMatch(/template label/);
    }
    expect(isTemplateShopSpeed(src("fast", "published", "Fast Padel Ball"))).toBe(false);
    const onlyTemplate = balls.filter((b) => isTemplateShopSpeed(b.specs.speedCategory) && b.specs.speedRating.value == null && !b.lab.length);
    expect(onlyTemplate.length).toBeGreaterThan(5);
    for (const b of onlyTemplate) expect(speedScore(b).value).toBeNull();
  });
  it("finds the lowest in-stock UK price per ball and per can, skipping unknown packs and out-of-stock", () => {
    const b = fixture({
      prices: [
        price({ perBallGbp: 0.5, perCanGbp: 1.5, inStock: false }),
        price({ perBallGbp: null, balls: null, cans: null, perCanGbp: null, priceGbp: 1 }),
        price({ perBallGbp: 1.2, perCanGbp: 3.6, url: "https://s.test/box" }),
        price({ perBallGbp: 1.6, perCanGbp: 4.8 }),
        price({ priceGbp: null, perBallGbp: null, perCanGbp: null, currency: "EUR" }),
      ],
    });
    expect(bestPerBall(b)?.url).toBe("https://s.test/box");
    expect(bestPerCan(b)?.perCanGbp).toBe(3.6);
    expect(bestPerBall(fixture())).toBeNull();
  });
  it("sorts deterministically with unknowns last", () => {
    const a = fixture({ id: "a", model: "A", specs: { speedRating: src(9) } });
    const b = fixture({ id: "b", model: "B" });
    const c = fixture({ id: "c", model: "C", specs: { speedCategory: src("slow") } });
    expect(sortBalls([b, c, a], "speed").map((x) => x.id)).toEqual(["a", "c", "b"]);
    expect(sortBalls([b, c, a], "price").map((x) => x.id)).toEqual(["a", "b", "c"]);
  });
  it("builds guides from stated data only: fast = fast, long-lasting = lab-ranked, cheapest = ascending", () => {
    const guides = buildBallGuides(balls);
    expect(guides.map((g) => g.slug)).toEqual(["fast-padel-balls", "long-lasting-padel-balls", "cheapest-padel-balls"]);
    const [fast, longLasting, cheap] = guides;
    expect(fast.ranked.length).toBeGreaterThan(3);
    for (const b of fast.ranked) expect(speedScore(b).value).toBe(3);
    for (const b of longLasting.ranked) expect(longevityScore(b).confidence).toBe("independent");
    for (const b of longLasting.alsoListed) expect(longevityScore(b).confidence).toBe("brand");
    const grades = longLasting.ranked.map((b) => longevityScore(b).value!);
    expect(grades).toEqual([...grades].sort((x, y) => y - x));
    const per = cheap.ranked.map((b) => bestPerBall(b)!.perBallGbp!);
    expect(per).toEqual([...per].sort((x, y) => x - y));
  });
  it("view rows carry the score basis and never show a price without a stated pack", () => {
    for (const b of balls) {
      const r = toBallRow(b, null);
      expect(r.speed.basis.length).toBeGreaterThan(10);
      if (r.perBall != null) expect(r.perBallPack).not.toBe("pack not stated");
    }
  });
});
